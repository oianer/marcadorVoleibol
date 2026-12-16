"""The screens before the recording, and the one after it, for FFmpeg, in the same encoding as the rest (F2,
and S4 of `patrocinadores-en-el-video`)."""

from dataclasses import dataclass
from pathlib import Path

from .errors import RendererError
from .image_list import list_args
from .project_package import Closing, Intro
from .rasterizer import rasterize_screen
from .video_info import VideoInfo

_LIST = "intro.ffconcat"
_CLOSING = "closing.png"
# Of the filter graph, where the instants are exact (see overlay.KEEP_TIMESTAMPS).
_TICKS_PER_MS = 90


@dataclass(frozen=True)
class IntroImages:
    duration_ms: int
    # At the frame rate of the video; the average one if it is variable.
    frame_count: int

    @property
    def input_args(self) -> tuple[str, ...]:
        """To be run in the folder of the images."""
        return list_args(_LIST)


@dataclass(frozen=True)
class ClosingImage:
    duration_ms: int
    # As that of `IntroImages`.
    frame_count: int

    @property
    def input_args(self) -> tuple[str, ...]:
        """To be run in the folder of the image: a single frame, that is repeated."""
        return ("-i", _CLOSING)


def prepare_intro(intro: Intro, video: VideoInfo, folder: Path) -> IntroImages | None:
    """Writes the screens, at the size of the video, and their list in an existing folder.

    `None` if there is nothing to show.
    """
    if not intro.screens:
        return None
    lines = ["ffconcat version 1.0"]
    try:
        for number, screen in enumerate(intro.screens, 1):
            name = f"intro-{number:04}.png"
            # A transparent one lets the first frame be seen (P3).
            background = None if screen.transparent else intro.background
            png = rasterize_screen(screen.frame, video.width, video.height, background)
            (folder / name).write_bytes(png)
            # Otherwise the times are rounded to 40 ms.
            lines += [f"file {name}", "option framerate 1000", f"duration {screen.duration_ms}ms"]
        (folder / _LIST).write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    except OSError as error:
        raise RendererError("No se han podido guardar las imágenes de la presentación.") from error
    duration_ms = intro.duration_ms
    return IntroImages(duration_ms, _frame_count(duration_ms, video))


def prepare_closing(
    closing: Closing | None, background: str, video: VideoInfo, folder: Path
) -> ClosingImage | None:
    """Writes the screen, at the size of the video, in an existing folder. `None` if there is none."""
    if closing is None:
        return None
    png = rasterize_screen(closing.frame, video.width, video.height, background)
    try:
        (folder / _CLOSING).write_bytes(png)
    except OSError as error:
        raise RendererError("No se ha podido guardar la imagen de la pantalla final.") from error
    return ClosingImage(closing.duration_ms, _frame_count(closing.duration_ms, video))


def _frame_count(duration_ms: int, video: VideoInfo) -> int:
    # `concat` takes the length of a segment from its average frame duration: at least two frames.
    return max(2, round(duration_ms * video.frame_rate / 1000))


def screens_filter(
    images: IntroImages | ClosingImage, first: str, screens: str, output: str, name: str
) -> str:
    """The screens as a video to go before or after the recording, as `output`.

    `first` gives the first frame of the video, in a time base of 1/90000: they keep its size, aspect and
    colors, which `concat` needs equal. The images of `screens` cover it, except the transparent ones.
    """
    ticks = images.duration_ms * _TICKS_PER_MS
    count = images.frame_count
    return (
        # Evenly spaced from 0, so that what follows starts exactly at `ticks`.
        f"{first}trim=end_frame=1,loop=loop={count - 1}:size=1,setpts=round(N*{ticks}/{count})[{name}_base];"
        f"[{name}_base]{screens}overlay=0:0:format=yuv420:eof_action=repeat{output}"
    )


def audio_filter(stream: str, intro: IntroImages, output: str, total_ms: int | None = None) -> str:
    """The audio later, with silence before it and, with `total_ms`, after it until then."""
    end = "" if total_ms is None else "," + silence_until(total_ms)
    return f"{stream}asetpts=PTS+{intro.duration_ms / 1000}/TB,aresample=async=1:first_pts=0{end}{output}"


def silence_until(total_ms: int) -> str:
    return f"apad=whole_dur={total_ms}ms"
