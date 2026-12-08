"""The whole process: from the package and the video to the finished file, or to nothing at all."""

import logging
import shutil
import tempfile
import time
from collections.abc import Callable
from dataclasses import dataclass
from itertools import count
from pathlib import Path
from threading import Event

from .composition import (
    BALANCED,
    Quality,
    audio_notices,
    audio_stream_count,
    estimate_mp4_bytes,
    mp4_args,
)
from .errors import JobCancelled, RendererError
from .ffmpeg_tools import FFmpegTools, run_ffmpeg
from .overlay import Overlay, prepare_overlay
from .project_package import ProjectPackage
from .result_check import check_result, original_end_ms
from .video_info import VideoInfo

_log = logging.getLogger(__name__)
_RETRIES = 10
_RETRY_SECONDS = 0.2

PREPARING = "Preparando el marcador"
GENERATING = "Generando el vídeo"
CHECKING = "Comprobando el resultado"


@dataclass(frozen=True)
class RenderJob:
    package: ProjectPackage
    video: VideoInfo
    tools: FFmpegTools
    folder: Path
    # Of the file, without extension.
    name: str
    quality: Quality = BALANCED
    # Only if the user has agreed to replace `output`.
    overwrite: bool = False

    @property
    def output(self) -> Path:
        return self.folder.absolute() / f"{self.name}.mp4"


@dataclass(frozen=True)
class Progress:
    """Of one phase. `None` if it is not known."""

    phase: str
    fraction: float | None = None
    remaining_seconds: float | None = None


@dataclass(frozen=True)
class RenderResult:
    file: Path
    notices: tuple[str, ...]


def replaces_original(job: RenderJob) -> bool:
    # Not by name: case, short names and links lead to the same file.
    return job.output.exists() and job.output.samefile(job.video.path)


def space_warning(job: RenderJob) -> str | None:
    """To be shown before starting."""
    try:
        needed = estimate_mp4_bytes(job.video, job.quality)
        free = shutil.disk_usage(job.folder).free
    except OSError:
        # `render` will explain it.
        return None
    if needed <= free:
        return None
    return (
        f"Puede faltar espacio en el disco: el resultado puede ocupar {_format_size(needed)} y quedan "
        f"{_format_size(free)} libres."
    )


def _format_size(size: int) -> str:
    """In the units of Windows."""
    unit, name = (1024**3, "GB") if size >= 1024**3 else (1024**2, "MB")
    return f"{size / unit:.1f} {name}".replace(".", ",")


def render(
    job: RenderJob,
    on_progress: Callable[[Progress], None] = lambda progress: None,
    cancel: Event | None = None,
) -> RenderResult:
    """If it raises, with `RendererError` or `JobCancelled`, it leaves no file.

    `on_progress` may be called from another thread.
    """
    cancel = cancel or Event()
    _check_output(job)
    partial: Path | None = None
    try:
        with tempfile.TemporaryDirectory(prefix="volleyscore-", ignore_cleanup_errors=True) as folder:
            on_progress(Progress(PREPARING))
            overlay = prepare_overlay(job.package, job.video, Path(folder))
            _stop_if(cancel)
            partial = _create_partial(job.output)
            _make(job, overlay, partial, on_progress, cancel)
        _stop_if(cancel)
        file = _publish(partial, job.output, job.overwrite)
    finally:
        if partial:
            _remove(partial)
    return RenderResult(file, tuple(audio_notices(job.video)))


def _stop_if(cancel: Event) -> None:
    if cancel.is_set():
        raise JobCancelled


def _check_output(job: RenderJob) -> None:
    if not job.folder.is_dir():
        raise RendererError("No se encuentra la carpeta de destino.")
    if replaces_original(job):
        raise RendererError("El resultado no puede reemplazar al vídeo original. Elige otro destino.")
    if job.output.exists() and not job.overwrite:
        raise RendererError(f"Ya existe el archivo {job.output.name}.")


def _create_partial(output: Path) -> Path:
    """Always a new file: one that already has that name may be the user's, even the original video."""
    for number in count(1):
        suffix = "" if number == 1 else f"-{number}"
        path = output.with_name(f"{output.stem}.partial{suffix}{output.suffix}")
        try:
            path.touch(exist_ok=False)
            return path
        except FileExistsError:
            continue
        except OSError as error:
            raise RendererError("No se puede escribir en la carpeta de destino.") from error


def _make(
    job: RenderJob, overlay: Overlay, partial: Path, on_progress: Callable[[Progress], None], cancel: Event
) -> None:
    video, tools = job.video, job.tools
    args = mp4_args(video, overlay, job.quality, partial)
    end_ms = original_end_ms(video, tools)
    on_time = _phase_progress(video.duration_ms, on_progress)
    run_ffmpeg(tools, args, cwd=overlay.folder, cancel=cancel, on_time=on_time)
    _stop_if(cancel)
    on_progress(Progress(CHECKING))
    check_result(partial, video, tools, end_ms=end_ms, audio_streams=audio_stream_count(video))


def _phase_progress(duration_ms: int, on_progress: Callable[[Progress], None]) -> Callable[[int], None]:
    start = time.monotonic()
    best = 0.0
    on_progress(Progress(GENERATING, 0.0))

    def on_time(ms: int) -> None:
        nonlocal best
        best = max(best, min(1.0, ms / duration_ms))
        if best > 0:
            on_progress(Progress(GENERATING, best, (time.monotonic() - start) * (1 - best) / best))

    return on_time


def _publish(partial: Path, output: Path, overwrite: bool) -> Path:
    """Gives it its final name, or another one if the existing file is in use or has just been created: the
    work of hours is not thrown away."""
    if overwrite:
        try:
            _retry(lambda: partial.replace(output))
            return output
        except OSError:
            _log.exception("Could not replace %s", output)
    for number in count(1):
        path = output if number == 1 else output.with_name(f"{output.stem} ({number}){output.suffix}")
        if not path.exists():
            break
    try:
        # On Windows it fails if it exists.
        _retry(lambda: partial.rename(path))
    except OSError as error:
        raise RendererError(f"No se ha podido guardar {path.name}.") from error
    return path


def _remove(path: Path) -> None:
    try:
        _retry(lambda: path.unlink(missing_ok=True))
    except OSError:
        _log.exception("Could not remove %s", path)


def _retry(action: Callable[[], object]) -> None:
    """Antivirus programs open new files for a moment."""
    for _ in range(_RETRIES):
        try:
            action()
            return
        except PermissionError:
            time.sleep(_RETRY_SECONDS)
    action()
