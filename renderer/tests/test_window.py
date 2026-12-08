"""Each scenario of the `windows-desktop-app` spec that depends on the window, with real files and FFmpeg."""

import logging
import tempfile
import time
import tkinter as tk
from pathlib import Path
from types import SimpleNamespace

import pytest

from volleyscore_renderer import app, render_job
from volleyscore_renderer.errors import RendererError
from volleyscore_renderer.window import MainWindow, format_remaining, output_name

SIZE = "320x180"
# Long enough to be cancelled while FFmpeg is working.
LONG = {"seconds": 30, "rate": "30", "size": "1280x720"}


class FakeDialogs:
    def __init__(self):
        self.file = self.folder = ""
        self.answer = True
        self.questions: list[str] = []
        self.errors: list[str] = []

    def open_file(self, parent, title, types, folder):
        return str(self.file)

    def open_folder(self, parent, title, folder):
        return str(self.folder)

    def confirm(self, parent, title, message):
        self.questions.append(message)
        return self.answer

    def error(self, parent, title, message):
        self.errors.append(message)


@pytest.fixture
def temporary(tmp_path, monkeypatch):
    """Where the temporary files of the job go."""
    path = tmp_path / "temp"
    path.mkdir()
    monkeypatch.setattr(tempfile, "tempdir", str(path))
    return path


def start_tk(attempts=5):
    for _ in range(attempts - 1):
        try:
            return tk.Tk()
        except tk.TclError:
            time.sleep(1)
    return tk.Tk()


@pytest.fixture(scope="module")
def interpreter():
    """Only one, and with retries: starting Tcl fails now and then on Windows."""
    root = start_tk()
    root.withdraw()
    yield root
    root.destroy()


@pytest.fixture
def ui(interpreter, tmp_path):
    root = tk.Toplevel(interpreter)
    root.withdraw()
    dialogs, opened = FakeDialogs(), []
    log = tmp_path / "registro.txt"
    window = MainWindow(root, log, dialogs, opened.append)
    ui = SimpleNamespace(window=window, root=root, dialogs=dialogs, opened=opened, log=log)
    yield ui
    if exists(root):
        dialogs.answer = True
        window.close()
        wait(ui, lambda: not exists(root))


def exists(root):
    try:
        return bool(root.winfo_exists())
    except tk.TclError:
        return False


def wait(ui, condition, seconds=60):
    end = time.monotonic() + seconds
    while not condition():
        assert time.monotonic() < end, "timed out"
        ui.root.update()
        time.sleep(0.01)


def choose(ui, *, package=None, video=None, folder=None):
    for path, button in ((package, ui.window.package_button), (video, ui.window.video_button)):
        if path:
            ui.dialogs.file = path
            button.invoke()
    if folder:
        ui.dialogs.folder = folder
        ui.window.folder_button.invoke()
    wait(ui, lambda: not ui.window.analyzing)


def run(ui):
    ui.window.start_button.invoke()
    assert ui.window.running
    wait(ui, lambda: not ui.window.running)


def report(ui):
    return ui.window.report.get("1.0", "end")


def enabled(widget):
    return not widget.instate(["disabled"])


@pytest.fixture
def folder(tmp_path):
    folder = tmp_path / "Vídeos" / "Temporada 26"
    folder.mkdir(parents=True)
    return folder


@pytest.fixture
def ready(ui, make_package, make_video, folder):
    """Everything chosen, with a short video. `changes` are the instants of the scoreboard."""

    def make(changes=(0, 500, 1000), **video):
        values = {"seconds": 2, "size": SIZE} | video
        path = make_video("Peñón.mp4", "-preset", "ultrafast", **values)
        states = [
            {"fromMs": ms, "frame": f"overlay/frames/{number:04}.svg"}
            for number, ms in enumerate(changes, start=1)
        ]
        package = make_package(timeline={"states": states, "endMs": None})
        choose(ui, package=package, video=path, folder=folder)
        return path

    return make


# --- Selection ---


def test_nothing_chosen(ui):
    assert not enabled(ui.window.start_button)
    assert not enabled(ui.window.cancel_button)
    assert not enabled(ui.window.open_button)
    assert ui.window.package_label.cget("text") == "Sin elegir"


def test_only_the_project(ui, make_package):
    choose(ui, package=make_package())
    project = ui.window.preflight.package.name
    assert ui.window.package_label.cget("text") == f"{project}\npackage.zip"
    assert report(ui).strip() == ""
    assert not enabled(ui.window.start_button)


def test_everything_chosen(ui, ready, folder):
    ready()
    assert ui.window.video_label.cget("text") == "Peñón.mp4\n320×180 · 00:02"
    assert ui.window.folder_label.cget("text") == str(folder)
    assert ui.window.names_label.cget("text").endswith(" - marcador.mp4")
    assert enabled(ui.window.start_button)


def test_the_folder_of_the_video_is_proposed(ui, make_video):
    video = make_video("a.mp4", size=SIZE)
    choose(ui, video=video)
    assert ui.window.folder == video.parent


def test_a_file_that_is_not_a_project(ui, make_video, tmp_path):
    broken = tmp_path / "broken.zip"
    broken.write_bytes(b"nothing")
    choose(ui, package=broken, video=make_video("a.mp4", size=SIZE))
    assert "no es un ZIP" in report(ui)
    assert not enabled(ui.window.start_button)


def test_dismissed_dialogs_change_nothing(ui):
    for button in (ui.window.package_button, ui.window.video_button, ui.window.folder_button):
        button.invoke()
    assert (ui.window.package_path, ui.window.video_path, ui.window.folder) == (None, None, None)


def test_quality_does_not_apply_to_the_overlay(ui):
    ui.window.output_buttons[1].invoke()
    assert not any(enabled(button) for button in ui.window.quality_buttons)
    ui.window.output_buttons[2].invoke()
    assert all(enabled(button) for button in ui.window.quality_buttons)


# --- Generation ---


def test_both_outputs(ui, ready, folder, temporary, monkeypatch):
    ready()
    phases = []
    original = ui.window._progressed

    def progressed(progress):
        original(progress)
        phases.append(ui.window.phase_label.cget("text"))

    monkeypatch.setattr(ui.window, "_progressed", progressed)
    ui.window.output_buttons[2].invoke()
    run(ui)
    name = ui.window.name
    assert sorted(path.name for path in folder.iterdir()) == [f"{name}.mov", f"{name}.mp4"]
    assert ui.window.phase_label.cget("text") == "Terminado"
    assert f"{name}.mov" in report(ui) and f"{name}.mp4" in report(ui)
    assert any("(1 de 2): " in text and "%" in text for text in phases)
    assert any("(2 de 2): " in text for text in phases)
    assert list(temporary.iterdir()) == []
    ui.window.open_button.invoke()
    assert ui.opened == [folder]


def test_warnings_have_to_be_accepted(ui, ready, folder):
    ready(changes=(0, 500, 5000))
    assert "Advertencia: " in report(ui)
    ui.dialogs.answer = False
    ui.window.start_button.invoke()
    assert not ui.window.running
    assert "no se ver" in ui.dialogs.questions[0]
    assert list(folder.iterdir()) == []


def test_replacing_has_to_be_accepted(ui, ready, folder, monkeypatch):
    ready()
    previous = folder / f"{ui.window.name}.mp4"
    previous.write_bytes(b"previous")
    ui.dialogs.answer = False
    ui.window.start_button.invoke()
    assert not ui.window.running
    assert previous.name in ui.dialogs.questions[0]
    assert previous.read_bytes() == b"previous"

    ui.dialogs.answer = True
    run(ui)
    assert list(folder.iterdir()) == [previous]
    assert previous.stat().st_size > 1000


def test_cancel(ui, ready, folder, temporary):
    video = ready(**LONG)
    other = folder / "otro.txt"
    other.write_text("mío", encoding="utf-8")
    ui.window.start_button.invoke()
    wait(ui, lambda: ": " in ui.window.phase_label.cget("text"))
    assert not enabled(ui.window.start_button) and not enabled(ui.window.video_button)
    ui.window.cancel_button.invoke()
    wait(ui, lambda: not ui.window.running)
    assert ui.window.phase_label.cget("text") == "Cancelado"
    assert list(folder.iterdir()) == [other]
    assert list(temporary.iterdir()) == []
    assert video.exists()
    assert enabled(ui.window.start_button) and not enabled(ui.window.open_button)


def test_closing_asks_and_can_be_refused(ui, ready, folder):
    ready(**LONG)
    ui.window.start_button.invoke()
    ui.dialogs.answer = False
    ui.window.close()
    assert exists(ui.root) and ui.window.running and not ui.window._cancel.is_set()


def test_closing_cancels(ui, ready, folder, temporary):
    ready(**LONG)
    ui.window.start_button.invoke()
    wait(ui, lambda: any(folder.iterdir()))
    ui.window.close()
    wait(ui, lambda: not exists(ui.root))
    assert list(folder.iterdir()) == []
    assert list(temporary.iterdir()) == []


@pytest.mark.parametrize("error, message", [
    (RendererError("FFmpeg ha fallado al generar el archivo."), "FFmpeg ha fallado"),
    (ValueError("boom"), "error inesperado"),
])  # fmt: skip
def test_failure(ui, ready, folder, monkeypatch, caplog, error, message):
    ready()

    def fail(*args, **kwargs):
        raise error

    monkeypatch.setattr(render_job, "run_ffmpeg", fail)
    with caplog.at_level(logging.ERROR):
        run(ui)
    assert message in report(ui)
    assert "Abrir registro" in report(ui)
    assert "Traceback" in caplog.text
    assert list(folder.iterdir()) == []
    ui.window.log_button.invoke()
    assert ui.opened == [ui.log]


def test_something_that_cannot_be_opened(ui, monkeypatch):
    def fail(path):
        raise OSError

    monkeypatch.setattr(ui.window, "_open_path", fail)
    ui.window.log_button.invoke()
    assert str(ui.log) in ui.dialogs.errors[0]


# --- Texts and log ---


@pytest.mark.parametrize("project, expected", [
    ("Peñón vs Rivas", "Peñón vs Rivas - marcador"),
    ('Final: A/B "2" <?>*|\\', "Final A B 2 - marcador"),
    ("  ..  ", "partido - marcador"),
    ("a" * 300, f"{'a' * 100} - marcador"),
])  # fmt: skip
def test_output_name(project, expected):
    assert output_name(project) == expected


@pytest.mark.parametrize("seconds, expected", [
    (5, "queda menos de 1 min"), (60, "queda 1 min"), (200, "quedan unos 3 min"),
    (3900, "queda 1 h 05 min"), (7500, "quedan unas 2 h 05 min"),
])  # fmt: skip
def test_format_remaining(seconds, expected):
    assert format_remaining(seconds) == expected


def test_log(tmp_path):
    logger = logging.getLogger()
    handlers, level = list(logger.handlers), logger.level
    try:
        path = app.start_log(tmp_path / "Peñón")
        logging.getLogger("volleyscore_renderer").info("Vídeo")
        assert "Vídeo" in path.read_text(encoding="utf-8")
    finally:
        for handler in [item for item in logger.handlers if item not in handlers]:
            logger.removeHandler(handler)
            handler.close()
        logger.setLevel(level)


def test_without_log(tmp_path):
    blocked = tmp_path / "file"
    blocked.write_bytes(b"")
    assert app.start_log(Path(blocked) / "folder") is None
