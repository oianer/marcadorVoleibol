"""The only window of the program.

Reading the files and generating the results run in other threads, which only talk to the window through a
queue: Tkinter must not be touched from them (D11).
"""

import logging
import os
import re
import tkinter as tk
from collections.abc import Callable
from dataclasses import replace
from pathlib import Path
from queue import Empty, SimpleQueue
from threading import Event, Thread
from tkinter import filedialog, messagebox, ttk

from .composition import BALANCED, QUALITIES
from .errors import JobCancelled, RendererError
from .preflight import Preflight, check_inputs, format_time
from .render_job import (
    MAKING_MOV,
    MAKING_MP4,
    Progress,
    RenderJob,
    RenderResult,
    existing_outputs,
    render,
    space_warning,
)

_log = logging.getLogger(__name__)

TITLE = "VolleyScore: generar el vídeo"
_POLL_MS = 100
_NOT_CHOSEN = "Sin elegir"
_UNEXPECTED = "Se ha producido un error inesperado. El registro contiene los detalles."
_SEE_LOG = "Puedes ver los detalles con «Abrir registro»."
_MP4, _MOV, _BOTH = "mp4", "mov", "both"
_OUTPUTS = ((_MP4, "Vídeo final (MP4)"), (_MOV, "Overlay transparente (MOV)"), (_BOTH, "Ambos"))
_PACKAGE_TYPES = (("Proyecto de VolleyScore", "*.zip"),)
_VIDEO_TYPES = (
    ("Vídeos", "*.mp4 *.mov *.mkv *.mts *.m2ts *.m4v *.avi *.webm"),
    ("Todos los archivos", "*.*"),
)
_MAX_NAME = 100


class Dialogs:
    """The dialogs of Windows, apart so that the tests can answer them."""

    def open_file(self, parent: tk.Misc, title: str, types: tuple, folder: Path | None) -> str:
        return filedialog.askopenfilename(parent=parent, title=title, filetypes=types, initialdir=folder)

    def open_folder(self, parent: tk.Misc, title: str, folder: Path | None) -> str:
        return filedialog.askdirectory(parent=parent, title=title, initialdir=folder, mustexist=True)

    def confirm(self, parent: tk.Misc, title: str, message: str) -> bool:
        return messagebox.askyesno(title, message, parent=parent, icon=messagebox.WARNING)

    def error(self, parent: tk.Misc, title: str, message: str) -> None:
        messagebox.showerror(title, message, parent=parent)


class MainWindow:
    def __init__(
        self,
        root: tk.Tk | tk.Toplevel,
        log_file: Path | None,
        dialogs: Dialogs | None = None,
        open_path: Callable[[Path], object] | None = None,
    ):
        self.root = root
        self._log_file = log_file
        self._dialogs = dialogs or Dialogs()
        self._open_path = open_path or os.startfile
        self._messages: SimpleQueue = SimpleQueue()

        self.package_path: Path | None = None
        self.video_path: Path | None = None
        self.folder: Path | None = None
        self.preflight: Preflight | None = None
        # Only the answer to the latest analysis counts.
        self._analysis = 0
        self.analyzing = False
        self.running = False
        self._cancel = Event()
        self._closing = False
        self._results_folder: Path | None = None
        self._steps: list[str] = []

        self.output = tk.StringVar(root, _MP4)
        self.quality = tk.StringVar(root, BALANCED.label)
        self._build()
        self._refresh()
        root.protocol("WM_DELETE_WINDOW", self.close)
        self._after = root.after(_POLL_MS, self._poll)

    # --- Layout ---

    def _build(self) -> None:
        root = self.root
        root.title(TITLE)
        root.columnconfigure(0, weight=1)
        root.rowconfigure(0, weight=1)
        frame = ttk.Frame(root, padding=16)
        frame.grid(sticky="nsew")
        frame.columnconfigure(0, weight=1)
        frame.rowconfigure(3, weight=1)

        files = ttk.LabelFrame(frame, text="Archivos", padding=10)
        files.grid(row=0, sticky="ew")
        files.columnconfigure(1, weight=1)
        self.package_label, self.package_button = self._file_row(
            files, 0, "Proyecto (ZIP)", self.choose_package
        )
        self.video_label, self.video_button = self._file_row(files, 1, "Vídeo", self.choose_video)
        self.folder_label, self.folder_button = self._file_row(
            files, 2, "Carpeta de destino", self.choose_folder
        )

        outputs = ttk.LabelFrame(frame, text="Qué generar", padding=10)
        outputs.grid(row=1, sticky="ew", pady=(10, 0))
        self.output_buttons = []
        for column, (value, text) in enumerate(_OUTPUTS):
            button = ttk.Radiobutton(
                outputs, text=text, value=value, variable=self.output, command=self._options_changed
            )
            button.grid(row=0, column=column, sticky="w", padx=(0, 20))
            self.output_buttons.append(button)
        self.names_label = self._wrapping_label(outputs, foreground="gray35")
        self.names_label.grid(row=1, column=0, columnspan=len(_OUTPUTS), sticky="ew", pady=(6, 0))
        outputs.columnconfigure(len(_OUTPUTS) - 1, weight=1)

        qualities = ttk.LabelFrame(frame, text="Calidad del vídeo final", padding=10)
        qualities.grid(row=2, sticky="ew", pady=(10, 0))
        self.quality_buttons = []
        for row, quality in enumerate(QUALITIES):
            button = ttk.Radiobutton(
                qualities, text=quality.label, value=quality.label, variable=self.quality
            )
            button.grid(row=row, column=0, sticky="w", padx=(0, 12))
            ttk.Label(qualities, text=quality.description).grid(row=row, column=1, sticky="w")
            self.quality_buttons.append(button)

        report = ttk.Frame(frame)
        report.grid(row=3, sticky="nsew", pady=(10, 0))
        report.columnconfigure(0, weight=1)
        report.rowconfigure(0, weight=1)
        self.report = tk.Text(
            report, height=8, width=72, wrap="word", font="TkDefaultFont", padx=8, pady=6,
            relief="solid", borderwidth=1, state="disabled",
        )  # fmt: skip
        self.report.grid(row=0, column=0, sticky="nsew")
        scroll = ttk.Scrollbar(report, command=self.report.yview)
        scroll.grid(row=0, column=1, sticky="ns")
        self.report.configure(yscrollcommand=scroll.set)
        self.report.tag_configure("error", foreground="#b00020")
        self.report.tag_configure("warning", foreground="#8a5300")
        self.report.tag_configure("success", foreground="#1b6e20")

        self.phase_label = ttk.Label(frame, text="")
        self.phase_label.grid(row=4, sticky="w", pady=(10, 2))
        self.bar = ttk.Progressbar(frame, maximum=100)
        self.bar.grid(row=5, sticky="ew")

        buttons = ttk.Frame(frame)
        buttons.grid(row=6, sticky="ew", pady=(12, 0))
        buttons.columnconfigure(1, weight=1)
        self.log_button = ttk.Button(buttons, text="Abrir registro", command=self.open_log)
        self.log_button.grid(row=0, column=0)
        self.open_button = ttk.Button(buttons, text="Abrir carpeta", command=self.open_folder)
        self.open_button.grid(row=0, column=2, padx=(0, 8))
        self.cancel_button = ttk.Button(buttons, text="Cancelar", command=self.cancel)
        self.cancel_button.grid(row=0, column=3, padx=(0, 8))
        self.start_button = ttk.Button(buttons, text="Generar", command=self.start)
        self.start_button.grid(row=0, column=4)

    def _file_row(
        self, parent: ttk.Frame, row: int, title: str, command: Callable[[], None]
    ) -> tuple[ttk.Label, ttk.Button]:
        ttk.Label(parent, text=title).grid(row=row, column=0, sticky="nw", padx=(0, 12), pady=4)
        label = self._wrapping_label(parent)
        label.grid(row=row, column=1, sticky="new", pady=4)
        button = ttk.Button(parent, text="Elegir…", command=command)
        button.grid(row=row, column=2, sticky="ne", padx=(12, 0))
        return label, button

    def _wrapping_label(self, parent: ttk.Frame, **options: str) -> ttk.Label:
        """Long names and paths go on in the next line instead of widening the window."""
        label = ttk.Label(parent, width=1, **options)
        label.bind("<Configure>", lambda event: label.configure(wraplength=event.width))
        return label

    # --- Selection ---

    def choose_package(self) -> None:
        chosen = self._dialogs.open_file(
            self.root, "Elegir el proyecto exportado", _PACKAGE_TYPES, _parent(self.package_path)
        )
        if chosen:
            self.package_path = Path(chosen)
            self._analyze()

    def choose_video(self) -> None:
        folder = _parent(self.video_path or self.package_path)
        chosen = self._dialogs.open_file(self.root, "Elegir el vídeo del partido", _VIDEO_TYPES, folder)
        if chosen:
            self.video_path = Path(chosen)
            # Next to the video, unless the user prefers another place.
            self.folder = self.folder or self.video_path.parent
            self._analyze()

    def choose_folder(self) -> None:
        chosen = self._dialogs.open_folder(self.root, "Elegir la carpeta de destino", self.folder)
        if chosen:
            self.folder = Path(chosen)
            self._clear_outcome()
            self._show_checks()
            self._refresh()

    def _options_changed(self) -> None:
        self._refresh()

    def _analyze(self) -> None:
        self._analysis += 1
        self.analyzing = True
        self.preflight = None
        self._clear_outcome()
        self._show([("Comprobando los archivos…", "")])
        self._refresh()
        Thread(
            target=_check,
            args=(self._messages, self._analysis, self.package_path, self.video_path),
            daemon=True,
        ).start()

    def _analyzed(self, number: int, preflight: Preflight | None) -> None:
        if number != self._analysis:
            return
        self.analyzing = False
        self.preflight = preflight
        if preflight is None:
            self._show([(_UNEXPECTED, "error")])
        else:
            self._show_checks()
        self._refresh()

    def _show_checks(self) -> None:
        if self.preflight is None:
            return
        lines = [(error, "error") for error in self.preflight.errors]
        lines += [(f"Advertencia: {warning}", "warning") for warning in self.preflight.warnings]
        self._show(lines)

    # --- State of the controls ---

    @property
    def name(self) -> str | None:
        """Of the generated files, without extension."""
        package = self.preflight.package if self.preflight else None
        return output_name(package.name) if package else None

    def can_start(self) -> bool:
        checks = self.preflight
        return bool(
            not self.running
            and not self.analyzing
            and self.folder
            and checks
            and checks.package
            and checks.video
            and not checks.errors
        )

    def _refresh(self) -> None:
        checks = self.preflight
        package = checks.package if checks else None
        video = checks.video if checks else None

        text = _NOT_CHOSEN
        if self.package_path:
            text = self.package_path.name
            if package:
                text = f"{package.name}\n{text}"
        self.package_label.configure(text=text)

        text = _NOT_CHOSEN
        if self.video_path:
            text = self.video_path.name
            if video:
                length = format_time(video.duration_ms).partition(".")[0]
                text += f"\n{video.width}×{video.height} · {length}"
        self.video_label.configure(text=text)
        self.folder_label.configure(text=str(self.folder) if self.folder else _NOT_CHOSEN)

        kinds = {_MP4: (".mp4",), _MOV: (".mov",), _BOTH: (".mov", ".mp4")}[self.output.get()]
        names = " y ".join(f"{self.name}{kind}" for kind in kinds) if self.name else ""
        self.names_label.configure(text=f"Se creará: {names}" if names else "")

        idle = not self.running
        for widget in (self.package_button, self.video_button, self.folder_button, *self.output_buttons):
            _enable(widget, idle)
        for widget in self.quality_buttons:
            _enable(widget, idle and self.output.get() != _MOV)
        _enable(self.start_button, self.can_start())
        _enable(self.cancel_button, self.running and not self._cancel.is_set())
        _enable(self.open_button, idle and self._results_folder is not None)
        _enable(self.log_button, self._log_file is not None)

    def _show(self, lines: list[tuple[str, str]]) -> None:
        self.report.configure(state="normal")
        self.report.delete("1.0", "end")
        for number, (text, tag) in enumerate(lines):
            self.report.insert("end", ("\n\n" if number else "") + text, tag)
        self.report.configure(state="disabled")

    def _clear_outcome(self) -> None:
        self._results_folder = None
        self.phase_label.configure(text="")
        self._set_bar(0)

    def _set_bar(self, percent: float | None) -> None:
        """`None`: working, without knowing how much is left."""
        if percent is None:
            if str(self.bar.cget("mode")) != "indeterminate":
                self.bar.configure(mode="indeterminate")
                self.bar.start()
        else:
            self.bar.stop()
            self.bar.configure(mode="determinate", value=percent)

    # --- Generation ---

    def start(self) -> None:
        if not self.can_start():
            return
        checks = self.preflight
        output = self.output.get()
        job = RenderJob(
            package=checks.package,
            video=checks.video,
            tools=checks.tools,
            folder=self.folder,
            name=self.name,
            mp4=output != _MOV,
            mov=output != _MP4,
            quality=next(quality for quality in QUALITIES if quality.label == self.quality.get()),
        )
        warnings = list(checks.warnings)
        if space := space_warning(job):
            warnings.append(space)
        if warnings and not self._dialogs.confirm(
            self.root, "Antes de empezar", "\n\n".join(warnings) + "\n\n¿Quieres continuar?"
        ):
            return
        if existing := existing_outputs(job):
            names = "\n".join(path.name for path in existing)
            verb, pronoun = ("existen", "los") if len(existing) > 1 else ("existe", "lo")
            question = f"Ya {verb}:\n{names}\n\n¿Quieres reemplazar{pronoun}?"
            if not self._dialogs.confirm(self.root, "Reemplazar archivos", question):
                return
            job = replace(job, overwrite=True)

        self.running = True
        self._cancel = Event()
        self._steps = [MAKING_MOV] * job.mov + [MAKING_MP4] * job.mp4
        self._clear_outcome()
        self._show([(f"Advertencia: {warning}", "warning") for warning in warnings])
        self._set_bar(None)
        self._refresh()
        # Not a daemon: it has to stop FFmpeg and delete its files before the program ends.
        Thread(target=_generate, args=(self._messages, job, self._cancel)).start()

    def cancel(self) -> None:
        if not self.running:
            return
        self._cancel.set()
        self.phase_label.configure(text="Cancelando…")
        self._set_bar(None)
        self._refresh()

    def close(self) -> None:
        asking = self.running and not self._cancel.is_set()
        question = "Se está generando el vídeo. Si cierras, se cancelará.\n\n¿Quieres cerrar?"
        if asking and not self._dialogs.confirm(self.root, "Cerrar", question):
            return
        if self.running:
            # It may have finished while the user was answering. Otherwise `_finish` closes.
            self._closing = True
            self.cancel()
        else:
            self._destroy()

    def _destroy(self) -> None:
        self.root.after_cancel(self._after)
        self.bar.stop()
        self.root.destroy()

    def _progressed(self, progress: Progress) -> None:
        if self._cancel.is_set():
            return
        text = progress.phase
        if len(self._steps) > 1 and progress.phase in self._steps:
            text += f" ({self._steps.index(progress.phase) + 1} de {len(self._steps)})"
        if progress.fraction is None:
            self._set_bar(None)
        else:
            percent = int(progress.fraction * 100)
            self._set_bar(percent)
            text += f": {percent} %"
        if progress.remaining_seconds is not None:
            text += f" · {format_remaining(progress.remaining_seconds)}"
        self.phase_label.configure(text=text)

    def _finish(self, phase: str, percent: int, lines: list[tuple[str, str]]) -> None:
        self.running = False
        if self._closing:
            self._destroy()
            return
        self.phase_label.configure(text=phase)
        self._set_bar(percent)
        self._show(lines)
        self._refresh()

    def _done(self, result: RenderResult) -> None:
        self._results_folder = result.files[0].parent
        names = "\n".join(path.name for path in result.files)
        lines = [(f"Archivos generados en {self._results_folder}:\n{names}", "success")]
        lines += [(notice, "warning") for notice in result.notices]
        self._finish("Terminado", 100, lines)

    def _failed(self, message: str) -> None:
        self._finish("No se ha podido generar", 0, [(message, "error"), (_SEE_LOG, "")])

    def _cancelled(self) -> None:
        self._finish("Cancelado", 0, [("Proceso cancelado. No se ha guardado ningún archivo.", "")])

    def _poll(self) -> None:
        handlers = {
            "analyzed": self._analyzed,
            "progress": self._progressed,
            "done": self._done,
            "failed": self._failed,
            "cancelled": self._cancelled,
        }
        # Before handling: a dialog or an error must not stop the polling.
        self._after = self.root.after(_POLL_MS, self._poll)
        while True:
            try:
                kind, *values = self._messages.get_nowait()
            except Empty:
                return
            handlers[kind](*values)
            if self._closing and not self.running:
                return

    # --- Opening ---

    def open_folder(self) -> None:
        if self._results_folder:
            self._open(self._results_folder)

    def open_log(self) -> None:
        if self._log_file:
            self._open(self._log_file)

    def _open(self, path: Path) -> None:
        try:
            self._open_path(path)
        except OSError:
            _log.exception("Could not open %s", path)
            self._dialogs.error(self.root, TITLE, f"No se ha podido abrir:\n{path}")


def _check(messages: SimpleQueue, number: int, package: Path | None, video: Path | None) -> None:
    try:
        preflight = check_inputs(package, video)
    except Exception:
        _log.exception("Could not check %s and %s", package, video)
        preflight = None
    else:
        for error in preflight.errors:
            _log.warning("%s (package: %s, video: %s)", error, package, video)
    messages.put(("analyzed", number, preflight))


def _generate(messages: SimpleQueue, job: RenderJob, cancel: Event) -> None:
    _log.info("Generating %s with quality %s from %s", job.outputs, job.quality.label, job.video)
    try:
        result = render(job, lambda progress: messages.put(("progress", progress)), cancel)
    except JobCancelled:
        _log.info("Cancelled")
        messages.put(("cancelled",))
    except RendererError as error:
        _log.exception("The job failed")
        messages.put(("failed", str(error)))
    except Exception:
        _log.exception("Unexpected error")
        messages.put(("failed", _UNEXPECTED))
    else:
        _log.info("Finished: %s", result.files)
        messages.put(("done", result))


def _enable(widget: ttk.Widget, enabled: bool) -> None:
    widget.state(["!disabled" if enabled else "disabled"])


def _parent(path: Path | None) -> Path | None:
    return path.parent if path else None


def output_name(project_name: str) -> str:
    """The name of the match, without what Windows does not accept in a file name."""
    name = re.sub(r'[<>:"/\\|?*\x00-\x1f]+', " ", project_name)
    name = " ".join(name.split())[:_MAX_NAME].strip(" .")
    return f"{name or 'partido'} - marcador"


def format_remaining(seconds: float) -> str:
    if seconds < 60:
        return "queda menos de 1 min"
    hours, minutes = divmod(round(seconds / 60), 60)
    if hours:
        return f"quedan unas {hours} h {minutes:02} min" if hours > 1 else f"queda 1 h {minutes:02} min"
    return f"quedan unos {minutes} min" if minutes > 1 else "queda 1 min"
