"""The screens before the recording, for FFmpeg, in the same encoding as the rest (F2)."""

from dataclasses import dataclass
from pathlib import Path

from .errors import RendererError
from .project_package import Intro
from .rasterizer import rasterize_screen
from .video_info import VideoInfo

_LIST = "intro.ffconcat"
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
        return ("-protocol_whitelist", "file", "-f", "concat", "-safe", "0", "-i", _LIST)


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
    # `concat` takes the length of a segment from its average frame duration: at least two frames.
    frame_count = max(2, round(duration_ms * video.frame_rate / 1000))
    return IntroImages(duration_ms, frame_count)


def intro_filter(intro: IntroImages, first: str, recording: str, screens: str, output: str) -> str:
    """The intro and then the recording, as `output`.

    `first` gives the first frame of the video, in a time base of 1/90000: the intro keeps its size, aspect
    and colors, which `concat` needs equal. The images of `screens` cover it, except the transparent ones.
    """
    ticks = intro.duration_ms * _TICKS_PER_MS
    count = intro.frame_count
    return (
        # Evenly spaced from 0, so that the recording starts exactly at `ticks`.
        f"{first}trim=end_frame=1,loop=loop={count - 1}:size=1,setpts=round(N*{ticks}/{count})[intro_base];"
        f"[intro_base]{screens}overlay=0:0:format=yuv420:eof_action=repeat[intro];"
        f"[intro]{recording}concat=n=2:v=1:a=0{output}"
    )


def audio_filter(stream: str, intro: IntroImages, output: str) -> str:
    """The audio later, with silence before it."""
    return f"{stream}asetpts=PTS+{intro.duration_ms / 1000}/TB,aresample=async=1:first_pts=0{output}"
