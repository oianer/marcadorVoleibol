"""The scoreboard over time, for FFmpeg: one image per state and the list of when each one is seen (D3)."""

from dataclasses import dataclass
from fractions import Fraction
from pathlib import Path, PurePosixPath

from .errors import RendererError
from .ffmpeg_tools import FFmpegTools, run_tool
from .placement import Placement, place_scoreboard
from .project_package import ProjectPackage
from .rasterizer import rasterize, transparent
from .video_info import VideoInfo

_LIST = "overlay.ffconcat"
_BLANK = "blank.png"
# The last image must outlast the video, whose declared duration may be wrong.
_EXTRA_MS = 3_600_000
# Output options that keep the instant of every frame, also with a variable frame rate.
KEEP_TIMESTAMPS = (
    "-fps_mode", "passthrough", "-enc_time_base:v", "1:90000", "-video_track_timescale", "90000",
)  # fmt: skip
_STANDARD_RATES = [Fraction(n, 1001) for n in (24000, 30000, 60000, 120000)] + [
    Fraction(n) for n in (24, 25, 30, 48, 50, 60, 100, 120)
]


@dataclass(frozen=True)
class Overlay:
    # FFmpeg has to run in it: some characters in the path of an image have a special meaning.
    folder: Path
    placement: Placement

    @property
    def input_args(self) -> tuple[str, ...]:
        # "Safe" lists, which is not needed for ours, cannot have options.
        return ("-protocol_whitelist", "file", "-f", "concat", "-safe", "0", "-i", _LIST)


def prepare_overlay(package: ProjectPackage, video: VideoInfo, folder: Path) -> Overlay:
    """Writes the images and the list in an existing folder."""
    placement = place_scoreboard(package, video.width, video.height)
    size = (placement.width, placement.height)
    changes = [(state.from_ms, _image_name(state.frame)) for state in package.states]
    if changes[0][0] > 0:
        changes.insert(0, (0, _BLANK))
    if package.end_ms is not None:
        changes.append((package.end_ms, _BLANK))
    try:
        (folder / _BLANK).write_bytes(transparent(*size))
        for name, svg in package.frames.items():
            (folder / _image_name(name)).write_bytes(rasterize(svg, *size))
        (folder / _LIST).write_text(_list(changes, video.duration_ms), encoding="utf-8", newline="\n")
    except OSError as error:
        raise RendererError("No se han podido guardar las imágenes del marcador.") from error
    return Overlay(folder, placement)


def _image_name(frame: str) -> str:
    return PurePosixPath(frame).stem + ".png"


def _list(changes: list[tuple[int, str]], video_ms: int) -> str:
    last_ms, last_image = changes[-1]
    changes = [*changes, (max(last_ms, video_ms) + _EXTRA_MS, last_image)]
    lines = ["ffconcat version 1.0"]
    for index, (from_ms, image) in enumerate(changes):
        # Otherwise images have 25 frames per second and the times are rounded to 40 ms.
        lines += [f"file {image}", "option framerate 1000"]
        if index + 1 < len(changes):
            lines.append(f"duration {changes[index + 1][0] - from_ms}ms")
    return "\n".join(lines) + "\n"


def composition_filter(video: VideoInfo, overlay: Overlay) -> str:
    """With the video as input 0 and the overlay as input 1. The result is `[out]`, in yuv420p."""
    place = overlay.placement
    base = [f"[0:{video.stream_index}]settb=1/90000"]
    if video.color_matrix is None and _is_hd(video):
        # FFmpeg would take it for SD, players do not, and the scoreboard would change its colors.
        base.append("setparams=colorspace=bt709")
    # `overlay` only places at even positions, because the color has half the resolution.
    odd_x, odd_y = place.x % 2, place.y % 2
    scoreboard = ["[1:v]format=rgba"]
    if odd_x or odd_y:
        scoreboard.append(f"pad=iw+{odd_x}:ih+{odd_y}:{odd_x}:{odd_y}:black@0")
    return (
        f"{','.join(base)}[base];{','.join(scoreboard)}[scoreboard];"
        f"[base][scoreboard]overlay={place.x - odd_x}:{place.y - odd_y}:"
        "format=yuv420:shortest=1:eof_action=repeat[out]"
    )


def _is_hd(video: VideoInfo) -> bool:
    return max(video.width, video.height) >= 1280 or min(video.width, video.height) > 576


def write_overlay_mov(video: VideoInfo, overlay: Overlay, output: Path, tools: FFmpegTools) -> None:
    """Transparent ProRes 4444, of the size and duration of the video. Does not overwrite."""
    # FFmpeg would neither overwrite it nor fail.
    if output.exists():
        raise RendererError(f"Ya existe el archivo {output.name}.")
    result = run_tool(
        tools.ffmpeg, *overlay_mov_args(video, overlay, output), timeout=None, cwd=overlay.folder
    )
    if result.returncode != 0:
        raise RendererError("No se ha podido generar el overlay transparente.")


def overlay_mov_args(video: VideoInfo, overlay: Overlay, output: Path) -> list[str]:
    rate = _constant_rate(video.frame_rate)
    place = overlay.placement
    filters = [
        "format=rgba",
        f"pad={video.width}:{video.height}:{place.x}:{place.y}:black@0",
        "scale=out_color_matrix=bt709:out_range=tv",
        "format=yuva444p10le",
        "setparams=color_primaries=bt709:color_trc=bt709",
        # Last, so that the rest is done once per image. Up: never before its time.
        f"fps={rate}:round=up",
    ]
    return [
        "-v", "error", "-n", *overlay.input_args, "-vf", ",".join(filters),
        "-frames:v", str(max(1, round(video.duration_ms * rate / 1000))),
        "-c:v", "prores_ks", "-profile:v", "4444", "-alpha_bits", "16", "-vendor", "apl0",
        "-f", "mov", str(output.absolute()),
    ]  # fmt: skip


def _constant_rate(rate: Fraction) -> Fraction:
    """Some containers round it, and editors expect the usual ones."""
    closest = min(_STANDARD_RATES, key=lambda standard: abs(standard - rate))
    if abs(closest - rate) <= closest / 1000:
        return closest
    return rate.limit_denominator(1001)
