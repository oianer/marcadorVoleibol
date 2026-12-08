"""Everything that has to be known before starting: what prevents it and what the user has to accept."""

from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

from .errors import RendererError
from .ffmpeg_tools import FFmpegTools, find_ffmpeg
from .project_package import ProjectPackage, read_package
from .video_info import VideoInfo, probe_video

_MAX_LISTED = 10


@dataclass(frozen=True)
class Preflight:
    # `None` if it could not be read; the reason is in `errors`.
    package: ProjectPackage | None
    video: VideoInfo | None
    tools: FFmpegTools | None
    errors: tuple[str, ...]
    warnings: tuple[str, ...]

    def can_start(self, *, warnings_accepted: bool = False) -> bool:
        return not self.errors and (warnings_accepted or not self.warnings)


def check_inputs(
    package_path: Path | None,
    video_path: Path | None,
    find_tools: Callable[[], FFmpegTools] = find_ffmpeg,
) -> Preflight:
    """Reports all the problems at once. Does not raise `RendererError`.

    A path not chosen yet is `None`: the other one is checked on its own.
    """
    errors: list[str] = []

    def attempt[T](action: Callable[[], T]) -> T | None:
        try:
            return action()
        except RendererError as error:
            errors.append(str(error))
            return None

    tools = attempt(find_tools)
    package = attempt(lambda: read_package(package_path)) if package_path else None
    video = attempt(lambda: probe_video(video_path, tools)) if tools and video_path else None

    warnings: list[str] = []
    if package and video:
        late_errors, late_warnings = _check_times(package, video)
        errors += late_errors
        warnings += late_warnings
    if video:
        warnings += _check_video(video)
    return Preflight(package, video, tools, tuple(errors), tuple(warnings))


def _check_times(package: ProjectPackage, video: VideoInfo) -> tuple[list[str], list[str]]:
    # At 0 the scoreboard appears with the video; it is not a change.
    changes = [state.from_ms for state in package.states if state.from_ms > 0]
    late = [time for time in changes if time >= video.duration_ms]
    if not late:
        return [], []
    end = format_time(video.duration_ms)
    if len(late) == len(changes):
        return [
            f"Todos los cambios del marcador son posteriores al final del vídeo ({end}). "
            "Comprueba que has elegido el vídeo de este partido."
        ], []
    times = ", ".join(format_time(time) for time in late[:_MAX_LISTED])
    if len(late) > _MAX_LISTED:
        times += f" y {len(late) - _MAX_LISTED} más"
    if len(late) == 1:
        return [], [f"1 cambio del marcador es posterior al final del vídeo ({end}) y no se verá: {times}."]
    return [], [
        f"{len(late)} cambios del marcador son posteriores al final del vídeo ({end}) y no se verán: {times}."
    ]


def _check_video(video: VideoInfo) -> list[str]:
    warnings = []
    if video.variable_frame_rate:
        warnings.append(
            "El vídeo tiene una frecuencia de fotogramas variable, algo habitual en los móviles. El "
            "resultado la conserva, pero algunos editores de vídeo no la admiten bien."
        )
    if video.hdr:
        warnings.append("El vídeo es HDR. El resultado no lo será y los colores pueden cambiar.")
    elif video.deep_color:
        warnings.append(
            "El vídeo tiene más de 8 bits de color. El resultado tendrá 8 y los degradados pueden perder "
            "calidad."
        )
    if video.interlaced:
        warnings.append(
            "El vídeo es entrelazado. El resultado se tratará como progresivo y pueden verse líneas en los "
            "movimientos rápidos."
        )
    if not video.square_pixels:
        warnings.append("El vídeo tiene píxeles no cuadrados. El marcador puede verse estirado.")
    return warnings


def format_time(ms: int) -> str:
    """`18:30.000` or `1:18:30.250`, as in VolleyScore Studio."""
    seconds, ms = divmod(ms, 1000)
    minutes, seconds = divmod(seconds, 60)
    hours, minutes = divmod(minutes, 60)
    prefix = f"{hours}:" if hours else ""
    return f"{prefix}{minutes:02}:{seconds:02}.{ms:03}"
