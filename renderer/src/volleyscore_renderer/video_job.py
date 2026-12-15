"""Generates the videos of the projects in another thread, one after another, in a queue (G5, G6, C1).

First `prepare`, which says what the user has to know; then `enqueue`.
"""

import logging
import re
from collections.abc import Callable
from dataclasses import dataclass, field
from functools import partial
from itertools import count
from pathlib import Path
from threading import Event, Lock, Thread
from uuid import uuid4

from . import keep_awake
from .composition import (
    QUALITIES,
    LimitEstimate,
    Option,
    Quality,
    SizeLimit,
    estimate_limit,
    format_size,
    smaller_short_sides,
)
from .errors import JobCancelled, RendererError
from .preflight import check_inputs
from .render_job import (
    CHECKING,
    GENERATING,
    Progress,
    RenderJob,
    RenderResult,
    no_space,
    render,
    space_shortage,
    space_warning,
)
from .storage import write_safely
from .video_info import VideoInfo

_log = logging.getLogger(__name__)
_UNEXPECTED = "Se ha producido un error inesperado."
_NO_COPY = "No se ha podido guardar una copia del proyecto para generar el vídeo."
_VIDEO_MISSING = "No se encuentra el vídeo del partido."
_VIDEO_CHANGED = "El vídeo ha cambiado desde que se puso en cola."
_FOLDER_MISSING = "No se encuentra la carpeta de destino."
SAME_PROJECT = "Ya hay un vídeo de este proyecto en cola."
_MAX_NAME = 100
# The oldest ones are forgotten (C1).
MAX_FINISHED = 20
# Windows takes them as devices, even with an extension.
_RESERVED = re.compile(r"(CON|PRN|AUX|NUL|(COM|LPT)[1-9¹²³]) *(\.|$)", re.IGNORECASE)
MODES = ("fast", "slow")
WAITING, RUNNING, DONE, FAILED, CANCELLED = "waiting", "running", "done", "failed", "cancelled"
_ACTIVE = (WAITING, RUNNING)
_FINISHED = (DONE, FAILED, CANCELLED)

Render = Callable[[RenderJob, Callable[[Progress], None], Event], RenderResult]


@dataclass(eq=False)
class _Job:
    id: str
    project_id: str
    job: RenderJob
    # The copy of the project, in the queue folder (C2).
    package: Path
    # Size and modification time of the video when it was queued (C3).
    video_stamp: tuple[int, int]
    state: str = WAITING
    cancel: Event = field(default_factory=Event)
    progress: Progress | None = None
    file: Path | None = None
    notices: tuple[str, ...] = ()
    error: str | None = None
    # In which order they finished.
    ended: int = 0

    def details(self, position: int | None) -> dict:
        limit = self.job.size_limit
        progress = self.progress
        return {
            "id": self.id,
            "state": self.state,
            # From 1, among the ones running or waiting, in the order they will be generated.
            "position": position,
            "projectId": self.project_id,
            "projectName": self.job.package.name,
            # Of the file; once done, the one it was saved with.
            "name": self.file.name if self.file else self.job.output.name,
            "limit": {"maxBytes": limit.max_bytes, "mode": "slow" if limit.slow else "fast"}
            if limit
            else None,
            "cancelling": self.state == RUNNING and self.cancel.is_set(),
            "phase": progress.phase if progress else None,
            "fraction": progress.fraction if progress else None,
            "remainingSeconds": progress.remaining_seconds if progress else None,
            "path": str(self.file) if self.file else None,
            "notices": list(self.notices),
            "error": self.error,
        }

    def left(self) -> float:
        """The share of its result still to be written, if it is running."""
        progress = self.progress
        if progress and progress.phase == GENERATING and progress.fraction is not None:
            return 1 - progress.fraction
        return 0.0 if progress and progress.phase == CHECKING else 1.0


class VideoJobs:
    """`folder` is where the copies of the projects are kept, `cola` in the data folder (C2)."""

    def __init__(self, folder: Path, render: Render = render):
        self._folder = folder
        self._render = render
        self._lock = Lock()
        self._jobs: list[_Job] = []
        self._prepared: _Job | None = None
        self._thread: Thread | None = None
        # Whether `_thread` still takes jobs.
        self._working = False
        self._paused = False
        self._closed = False
        self._ended = count(1)

    def prepare(
        self,
        project_id: str,
        package: bytes,
        video: Path,
        folder: Path,
        quality: str,
        name: str | None = None,
        max_bytes: int | None = None,
        mode: str = "fast",
        short_side: int | None = None,
    ) -> dict:
        """`package` is the ZIP of the project, as exported: from now on, the project can change.
        `name` is the one chosen for the result, or `None` for that of the match. `max_bytes`, the size limit,
        if any, with its `mode`; `short_side`, the smaller size proposed for it, if the user accepts it.

        Returns an `id` for `enqueue`, or `None` if there are `errors`; with a size limit, also what will
        happen with it, as `estimate_limit`, in `limit`. Only the last one prepared can be queued.
        """
        chosen = next((item for item in QUALITIES if item.name == quality), None)
        if chosen is None:
            raise ValueError("Unknown quality")
        limit = _size_limit(max_bytes, mode)
        if short_side is not None and limit is None:
            raise ValueError("A smaller size needs a size limit")
        if self._closed:
            raise RuntimeError("The queue is closed")
        job_id = uuid4().hex
        copy = self._folder / f"{job_id}.zip"
        try:
            write_safely(copy, package)
        except OSError:
            _log.exception("Could not save %s", copy)
            self._replace_prepared(None)
            return {"id": None, "errors": [_NO_COPY], "warnings": []} | ({"limit": None} if limit else {})
        try:
            return self._prepare(job_id, copy, project_id, video, folder, chosen, name, limit, short_side)
        except BaseException:
            _delete(copy)
            raise

    def _prepare(
        self,
        job_id: str,
        copy: Path,
        project_id: str,
        video: Path,
        folder: Path,
        chosen: Quality,
        name: str | None,
        limit: SizeLimit | None,
        short_side: int | None,
    ) -> dict:
        checks = check_inputs(copy, video)
        errors, warnings = list(checks.errors), list(checks.warnings)
        prepared = estimate = None
        if not folder.is_dir():
            errors.append("No se encuentra la carpeta de destino. Elige otra.")
        if limit and checks.video and checks.package:
            if short_side is not None and short_side not in smaller_short_sides(checks.video):
                raise ValueError("Not a size that can be proposed for this video")
            estimate = estimate_limit(
                checks.video, limit.max_bytes, checks.package.intro.duration_ms, short_side
            )
            if not estimate.fits:
                errors.append(too_small(estimate))
        if not errors:
            try:
                stat = video.stat()
            except OSError:
                errors.append(_VIDEO_MISSING)
        if not errors:
            job = RenderJob(
                package=checks.package,
                video=checks.video,
                tools=checks.tools,
                folder=folder,
                name=output_name(name, checks.package.name),
                quality=chosen,
                size_limit=limit,
                short_side=short_side,
            )
            prepared = _Job(job_id, project_id, job, copy, (stat.st_size, stat.st_mtime_ns))
            warnings += self._queue_warnings(prepared)
        for error in errors:
            _log.warning("%s (video: %s, folder: %s)", error, video, folder)
        self._replace_prepared(prepared)
        if prepared is None:
            _delete(copy)
        result = {"id": prepared.id if prepared else None, "errors": errors, "warnings": warnings}
        if limit:
            result["limit"] = _limit_details(estimate) if estimate else None
        return result

    def _queue_warnings(self, prepared: _Job) -> list[str]:
        """The space with the others in the queue (C5), and whether this project is already in it."""
        with self._lock:
            active = [job for job in self._jobs if job.state in _ACTIVE]
            waiting = [job.job for job in active if job.state == WAITING]
            running = next(((job.job, job.left()) for job in active if job.state == RUNNING), None)
        warnings = []
        if space := space_warning(prepared.job, waiting, running):
            warnings.append(space)
        if any(job.project_id == prepared.project_id for job in active):
            warnings.append(SAME_PROJECT)
        return warnings

    def _replace_prepared(self, prepared: _Job | None) -> None:
        """The previous one can no longer be queued, so its copy goes."""
        with self._lock:
            previous, self._prepared = self._prepared, prepared
        if previous:
            _delete(previous.package)

    def enqueue(self, prepared_id: str) -> int:
        """At the end of the queue. Returns its position: 1 if it starts now."""
        with self._lock:
            if self._closed:
                raise RuntimeError("The queue is closed")
            prepared = self._prepared
            if prepared is None or prepared.id != prepared_id:
                raise ValueError("Not the last prepared job")
            self._prepared = None
            self._jobs.append(prepared)
            position = self._positions()[prepared.id]
            self._wake()
        _log.info("Queued %s in position %s", prepared.job.output, position)
        return position

    def queue(self) -> dict:
        """`paused` and the `jobs`: the one running and those waiting, in order, and then those finished, the
        last one first."""
        with self._lock:
            positions = self._positions()
            active = [job for job in self._jobs if job.state in _ACTIVE]
            finished = sorted(
                (job for job in self._jobs if job.state in _FINISHED), key=lambda job: -job.ended
            )
            jobs = [job.details(positions.get(job.id)) for job in (*active, *finished)]
            return {"paused": self._paused, "jobs": jobs}

    def cancel(self, job_id: str | None = None) -> bool:
        """Only the one running; without `job_id`, whichever it is. `False` if it is not running."""
        with self._lock:
            job = self._running()
            if job is None or job_id not in (None, job.id):
                return False
            job.cancel.set()
            return True

    def move(self, job_id: str, offset: int) -> bool:
        """One place up (-1) or down (+1) among those waiting. `False` if it is not waiting, maybe because it
        has just started, or there is nowhere to go."""
        if offset not in (-1, 1):
            raise ValueError("Invalid offset")
        with self._lock:
            waiting = [index for index, job in enumerate(self._jobs) if job.state == WAITING]
            place = next(
                (place for place, index in enumerate(waiting) if self._jobs[index].id == job_id), None
            )
            if place is None or not 0 <= place + offset < len(waiting):
                return False
            first, second = waiting[place], waiting[place + offset]
            self._jobs[first], self._jobs[second] = self._jobs[second], self._jobs[first]
            return True

    def remove(self, job_id: str) -> bool:
        """One waiting or finished, with its copy of the project. `False` if not, or if it is running."""
        with self._lock:
            job = next((job for job in self._jobs if job.id == job_id and job.state != RUNNING), None)
            if job is None:
                return False
            self._jobs.remove(job)
        _delete(job.package)
        return True

    def resume(self) -> None:
        with self._lock:
            self._paused = False
            if not self._closed:
                self._wake()

    def folder_of(self, job_id: str) -> Path | None:
        """Where the video of a finished job is."""
        with self._lock:
            job = next((job for job in self._jobs if job.id == job_id and job.state == DONE), None)
            return job.file.parent if job else None

    def close(self) -> None:
        """Stops whatever is being done, waits for it and deletes the copies of the projects."""
        with self._lock:
            self._closed = self._paused = True
            if job := self._running():
                job.cancel.set()
            thread = self._thread
        if thread:
            thread.join()
        # What was done is still known, but nothing else can be generated.
        with self._lock:
            jobs = list(self._jobs)
            prepared, self._prepared = self._prepared, None
        for job in (*jobs, *([prepared] if prepared else [])):
            _delete(job.package)

    # --- Until the interface uses the queue ---

    def start(self, prepared_id: str) -> None:
        self.enqueue(prepared_id)

    def status(self) -> dict:
        """The video being generated, or about to be, or the last one finished."""
        with self._lock:
            job = next((job for job in self._jobs if job.state in _ACTIVE), None)
            if job is None:
                job = max(
                    (job for job in self._jobs if job.state in _FINISHED),
                    key=lambda job: job.ended,
                    default=None,
                )
            if job is None:
                return {"state": "idle"}
            details = job.details(None)
        state = details["state"]
        keys = ["projectId", "name"]
        if state in _ACTIVE:
            state = RUNNING
            keys += ["cancelling", "phase", "fraction", "remainingSeconds"]
        elif state == DONE:
            keys += ["path", "notices"]
        elif state == FAILED:
            keys += ["error"]
        return {"state": state} | {key: details[key] for key in keys}

    @property
    def result(self) -> Path | None:
        """The last video, if it was the last thing done."""
        with self._lock:
            last = max(
                (job for job in self._jobs if job.state in _FINISHED), key=lambda job: job.ended, default=None
            )
            return last.file if last and last.state == DONE else None

    # --- The thread that generates ---

    def _positions(self) -> dict[str, int]:
        active = [job for job in self._jobs if job.state in _ACTIVE]
        return {job.id: position for position, job in enumerate(active, start=1)}

    def _running(self) -> _Job | None:
        return next((job for job in self._jobs if job.state == RUNNING), None)

    def _wake(self) -> None:
        """With the lock."""
        if self._working or self._paused:
            return
        self._working = True
        # Not a daemon: it has to stop FFmpeg and delete its files before the program ends.
        self._thread = Thread(target=self._work, name="videos")
        self._thread.start()

    def _work(self) -> None:
        keep_awake.keep_awake()
        try:
            while job := self._next():
                self._run(job)
        finally:
            keep_awake.allow_sleep()

    def _next(self) -> _Job | None:
        """The first one waiting, already running, with the same lock as `move`: what starts, has started."""
        with self._lock:
            job = None
            if not self._paused:
                job = next((job for job in self._jobs if job.state == WAITING), None)
            if job is None:
                self._working = False
                return None
            job.state = RUNNING
            return job

    def _run(self, job: _Job) -> None:
        task = job.job
        if problem := _problem(job):
            _log.warning("%s Not generating %s from %s", problem, task.output, task.video.path)
            self._finish(job, FAILED, error=problem)
            return
        _log.info(
            "Generating %s with quality %s, limit %s and short side %s from %s",
            task.output, task.quality.name, task.size_limit, task.short_side, task.video.path,
        )  # fmt: skip
        try:
            result = self._render(task, partial(self._progressed, job), job.cancel)
        except JobCancelled:
            _log.info("Cancelled")
            self._finish(job, CANCELLED)
        except RendererError as error:
            _log.exception("The job failed")
            self._finish(job, FAILED, error=str(error))
        except Exception:
            _log.exception("Unexpected error")
            self._finish(job, FAILED, error=_UNEXPECTED)
        else:
            _log.info("Finished: %s", result.file)
            # The name may not be the one it started with.
            self._finish(job, DONE, file=result.file, notices=tuple(result.notices))

    def _progressed(self, job: _Job, progress: Progress) -> None:
        with self._lock:
            job.progress = progress

    def _finish(self, job: _Job, state: str, **details) -> None:
        with self._lock:
            job.state, job.ended, job.progress = state, next(self._ended), None
            for key, value in details.items():
                setattr(job, key, value)
            finished = sorted(
                (job for job in self._jobs if job.state in _FINISHED), key=lambda job: job.ended
            )
            forgotten = finished[:-MAX_FINISHED]
            for old in forgotten:
                self._jobs.remove(old)
        for old in forgotten:
            _delete(old.package)


def _problem(job: _Job) -> str | None:
    """Why it cannot start now (C3): the video has to be the same one, and fit."""
    task = job.job
    try:
        stat = task.video.path.stat()
    except OSError:
        return _VIDEO_MISSING
    if (stat.st_size, stat.st_mtime_ns) != job.video_stamp:
        return _VIDEO_CHANGED
    if not task.folder.is_dir():
        return _FOLDER_MISSING
    shortage = space_shortage(task)
    return no_space(shortage) if shortage else None


def _delete(path: Path) -> None:
    try:
        path.unlink(missing_ok=True)
    except OSError:
        _log.exception("Could not delete %s", path)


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


def check_limit(path: Path, max_bytes: int, mode: str, intro_ms: int = 0) -> dict:
    """What will happen with a size limit, to be shown while it is typed (D7): `errors` if the video cannot
    be read; `limit` otherwise."""
    _size_limit(max_bytes, mode)
    if isinstance(intro_ms, bool) or not isinstance(intro_ms, int) or intro_ms < 0:
        raise ValueError("Invalid intro duration")
    try:
        video = _probe_cached(path)
    except RendererError as error:
        return {"errors": [str(error)], "limit": None}
    estimate = estimate_limit(video, max_bytes, intro_ms)
    errors = [] if estimate.fits else [too_small(estimate)]
    return {"errors": errors, "limit": _limit_details(estimate)}


def too_small(estimate: LimitEstimate) -> str:
    return (
        "El peso máximo es demasiado pequeño para este vídeo: como mínimo, "
        f"{format_size(estimate.minimum_bytes, up=True)}."
    )


def _size_limit(max_bytes: int | None, mode: str) -> SizeLimit | None:
    if mode not in MODES:
        raise ValueError("Unknown mode")
    if max_bytes is None:
        return None
    if isinstance(max_bytes, bool) or not isinstance(max_bytes, int) or max_bytes <= 0:
        raise ValueError("Invalid size limit")
    return SizeLimit(max_bytes, slow=mode == "slow")


_probed: dict[tuple, VideoInfo] = {}
_probed_lock = Lock()


def _probe_cached(path: Path) -> VideoInfo:
    """Reading a video takes a while and the limit changes as it is typed. Raises `RendererError`."""
    try:
        stat = path.stat()
    except OSError as error:
        raise RendererError("No se encuentra el archivo de vídeo.") from error
    key = (str(path), stat.st_size, stat.st_mtime_ns)
    with _probed_lock:
        if key in _probed:
            return _probed[key]
    checks = check_inputs(None, path)
    if checks.video is None:
        raise RendererError(checks.errors[0] if checks.errors else "No se puede leer el vídeo.")
    with _probed_lock:
        # Only the last one: it is the one being chosen.
        _probed.clear()
        _probed[key] = checks.video
    return checks.video


def _limit_details(estimate: LimitEstimate) -> dict:
    return {
        **_option_details(estimate.current),
        "fits": estimate.fits,
        "minimumBytes": estimate.minimum_bytes,
        "unneeded": estimate.unneeded,
        "approximate": estimate.approximate,
        "proposal": _option_details(estimate.proposal) if estimate.proposal else None,
        "neededBytes": estimate.needed_bytes,
    }


def _option_details(option: Option) -> dict:
    return {
        "width": option.width,
        "height": option.height,
        "shortSide": option.short_side,
        "level": option.level,
        "estimatedBytes": option.estimated_bytes,
    }


def output_name(chosen: str | None, match: str) -> str:
    """Without extension: the chosen name or, if it has nothing usable, that of the match (N3)."""
    name = _file_name(chosen or "") or _file_name(match) or "partido"
    return f"_{name}" if _RESERVED.match(name) else name


def _file_name(text: str) -> str:
    """Without what Windows does not accept in a file name."""
    name = " ".join(re.sub(r'[<>:"/\\|?*\x00-\x1f]+', " ", text).split()).rstrip(" .")
    if name.lower().endswith(".mp4"):
        name = name[: -len(".mp4")]
    return name.strip(" .")[:_MAX_NAME].strip(" .")
