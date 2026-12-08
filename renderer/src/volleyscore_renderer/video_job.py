"""Generates the video of a project in another thread, one at a time (G5, G6).

First `prepare`, which says what the user has to know; then `start`.
"""

import logging
import re
import tempfile
from dataclasses import dataclass, replace
from pathlib import Path
from threading import Event, Lock, Thread
from uuid import uuid4

from .composition import QUALITIES
from .errors import JobCancelled, RendererError
from .preflight import check_inputs
from .render_job import Progress, RenderJob, render, replaces_original, space_warning

_log = logging.getLogger(__name__)
_UNEXPECTED = "Se ha producido un error inesperado."
_MAX_NAME = 100


@dataclass(frozen=True)
class _Prepared:
    id: str
    project_id: str
    job: RenderJob


class VideoJobs:
    def __init__(self):
        self._lock = Lock()
        self._prepared: _Prepared | None = None
        self._thread: Thread | None = None
        self._cancel = Event()
        self._closed = False
        self._result: Path | None = None
        self._status: dict = {"state": "idle"}

    def prepare(self, project_id: str, package: bytes, video: Path, folder: Path, quality: str) -> dict:
        """`package` is the ZIP of the project, as exported: from now on, the project can change.

        Returns an `id` for `start`, or `None` if there are `errors`.
        """
        chosen = next((item for item in QUALITIES if item.name == quality), None)
        if chosen is None:
            raise ValueError("Unknown quality")
        with tempfile.TemporaryDirectory(prefix="volleyscore-", ignore_cleanup_errors=True) as temporary:
            path = Path(temporary) / "project.zip"
            path.write_bytes(package)
            checks = check_inputs(path, video)
        errors, warnings, existing = list(checks.errors), list(checks.warnings), None
        prepared = None
        if not folder.is_dir():
            errors.append("No se encuentra la carpeta de destino. Elige otra.")
        if not errors:
            job = RenderJob(
                package=checks.package,
                video=checks.video,
                tools=checks.tools,
                folder=folder,
                name=output_name(checks.package.name),
                quality=chosen,
            )
            if replaces_original(job):
                errors.append("El resultado no puede reemplazar al vídeo original. Elige otra carpeta.")
            else:
                prepared = _Prepared(uuid4().hex, project_id, job)
                if space := space_warning(job):
                    warnings.append(space)
                if job.output.exists():
                    existing = job.output.name
        for error in errors:
            _log.warning("%s (video: %s, folder: %s)", error, video, folder)
        with self._lock:
            self._prepared = prepared
        return {
            "id": prepared.id if prepared else None,
            "errors": errors,
            "warnings": warnings,
            "existing": existing,
        }

    def start(self, prepared_id: str, overwrite: bool) -> None:
        """`overwrite`: the user agrees to replace `existing`."""
        with self._lock:
            if self._closed or self._is_running():
                raise RuntimeError("Another video is being generated")
            prepared = self._prepared
            if prepared is None or prepared.id != prepared_id:
                raise ValueError("Not the last prepared job")
            self._prepared = None
            job = replace(prepared.job, overwrite=overwrite is True)
            self._cancel = Event()
            self._result = None
            self._status = {
                "state": "running",
                "projectId": prepared.project_id,
                "name": job.output.name,
                "cancelling": False,
                "phase": None,
                "fraction": None,
                "remainingSeconds": None,
            }
            # Not a daemon: it has to stop FFmpeg and delete its files before the program ends.
            self._thread = Thread(target=self._run, args=(job, self._cancel))
            self._thread.start()

    def status(self) -> dict:
        with self._lock:
            return dict(self._status)

    @property
    def result(self) -> Path | None:
        """The last video, if it was the last thing done."""
        with self._lock:
            return self._result

    def cancel(self) -> None:
        with self._lock:
            if self._is_running():
                self._cancel.set()
                self._status["cancelling"] = True

    def close(self) -> None:
        """Stops whatever is being done, and waits for it."""
        with self._lock:
            self._closed = True
            self._cancel.set()
            thread = self._thread
        if thread:
            thread.join()

    def _is_running(self) -> bool:
        return self._status["state"] == "running"

    def _run(self, job: RenderJob, cancel: Event) -> None:
        _log.info("Generating %s with quality %s from %s", job.output, job.quality.name, job.video)
        try:
            result = render(job, self._progressed, cancel)
        except JobCancelled:
            _log.info("Cancelled")
            self._finish("cancelled")
        except RendererError as error:
            _log.exception("The job failed")
            self._finish("failed", error=str(error))
        except Exception:
            _log.exception("Unexpected error")
            self._finish("failed", error=_UNEXPECTED)
        else:
            _log.info("Finished: %s", result.file)
            self._finish("done", result.file, path=str(result.file), notices=list(result.notices))

    def _progressed(self, progress: Progress) -> None:
        with self._lock:
            self._status |= {
                "phase": progress.phase,
                "fraction": progress.fraction,
                "remainingSeconds": progress.remaining_seconds,
            }

    def _finish(self, state: str, result: Path | None = None, **details) -> None:
        with self._lock:
            self._result = result
            common = {key: self._status[key] for key in ("projectId", "name")}
            self._status = {"state": state, **common, **details}


def check_video(path: Path) -> dict:
    """What can be known about a video on its own."""
    details = {"found": path.is_file(), "name": path.name, "folder": str(path.parent)}
    if not details["found"]:
        return details | {"width": None, "height": None, "durationMs": None, "errors": [], "warnings": []}
    checks = check_inputs(None, path)
    for error in checks.errors:
        _log.warning("%s (video: %s)", error, path)
    video = checks.video
    return details | {
        "width": video.width if video else None,
        "height": video.height if video else None,
        "durationMs": video.duration_ms if video else None,
        "errors": list(checks.errors),
        "warnings": list(checks.warnings),
    }


def output_name(project_name: str) -> str:
    """The name of the match, without what Windows does not accept in a file name."""
    name = re.sub(r'[<>:"/\\|?*\x00-\x1f]+', " ", project_name)
    name = " ".join(name.split())[:_MAX_NAME].strip(" .")
    return f"{name or 'partido'} - marcador"
