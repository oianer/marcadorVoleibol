"""The scoreboard over time, for FFmpeg: one image per state and the list of when each one is seen (D3)."""

from dataclasses import dataclass
from pathlib import Path, PurePosixPath

from .errors import RendererError
from .intro import IntroImages, intro_filter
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


def composition_filter(
    video: VideoInfo,
    overlay: Overlay,
    intro: IntroImages | None = None,
    *,
    size: tuple[int, int] | None = None,
) -> str:
    """With the video as input 0, the overlay as input 1 and the intro, if any, as input 2. The result is
    `[out]`, in yuv420p.

    With `size`, the video is resized first, and the overlay and the intro have to be prepared for it: the
    scoreboard is drawn sharp, not resized (D6 of `limite-de-tamano-del-video`).
    """
    place = overlay.placement
    base = [f"[0:{video.stream_index}]settb=1/90000"]
    if video.color_matrix is None and _is_hd(video):
        # FFmpeg would take it for SD, players do not, and the scoreboard would change its colors.
        base.append("setparams=colorspace=bt709")
    if size and size != (video.width, video.height):
        # The sizes keep the aspect, rounded to even numbers: the pixels stay square.
        base.append(f"scale={size[0]}:{size[1]},setsar=1")
    # `overlay` only places at even positions, because the color has half the resolution.
    odd_x, odd_y = place.x % 2, place.y % 2
    scoreboard = ["[1:v]format=rgba"]
    if odd_x or odd_y:
        scoreboard.append(f"pad=iw+{odd_x}:ih+{odd_y}:{odd_x}:{odd_y}:black@0")
    if intro:
        base.append("split[base][first]")
    else:
        base[-1] += "[base]"
    graph = (
        f"{','.join(base)};{','.join(scoreboard)}[scoreboard];"
        f"[base][scoreboard]overlay={place.x - odd_x}:{place.y - odd_y}:"
        f"format=yuv420:shortest=1:eof_action=repeat{'[recording]' if intro else '[out]'}"
    )
    if intro:
        graph += ";" + intro_filter(intro, "[first]", "[recording]", "[2:v]", "[out]")
    return graph


def _is_hd(video: VideoInfo) -> bool:
    return max(video.width, video.height) >= 1280 or min(video.width, video.height) > 576
