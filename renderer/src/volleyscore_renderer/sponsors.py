"""The sponsor pieces over the recording and under the scoreboard, for FFmpeg (S4 of
`patrocinadores-en-el-video`).

One input per piece. The number of images depends on what the piece shows and not on how long the video is.
"""

import math
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

from .image_list import image_list, list_args
from .placement import even_position, place_scoreboard, video_unit
from .project_package import OverlayState, SponsorFrames, SponsorPiece, SponsorTicker
from .rasterizer import mixed, rasterize, rasterize_strip, transparent
from .video_info import VideoInfo

# Between nothing and an image, or between two images.
_FADE_STEPS = 4
# Of the filter graph, where the instants are exact (see overlay.KEEP_TIMESTAMPS).
_TICKS_PER_MS = 90
_TICKS_PER_SECOND = 90_000


@dataclass(frozen=True)
class FramesImages:
    """Still images, placed as the scoreboard, in the folder of the overlay."""

    list_name: str
    x: int
    y: int

    @property
    def input_args(self) -> tuple[str, ...]:
        return list_args(self.list_name)

    def filter(self, source: str, base: str, output: str, label: str) -> str:
        """Over `base`. `source` is its input and `label`, a name that no other piece uses."""
        x, y, odd_x, odd_y = even_position(self.x, self.y)
        pad = f",pad=iw+{odd_x}:ih+{odd_y}:{odd_x}:{odd_y}:black@0" if odd_x or odd_y else ""
        return (
            f"{source}format=rgba{pad}[{label}];"
            f"{base}[{label}]overlay={x}:{y}:format=yuv420:shortest=1:eof_action=repeat{output}"
        )


@dataclass(frozen=True)
class TickerRun:
    """Times at regular intervals, in milliseconds: from `from_ms`, every `every_ms` and for `duration_ms`."""

    from_ms: int
    # `None`: until the end of the recording.
    duration_ms: int | None
    every_ms: int = 0
    count: int = 1


@dataclass(frozen=True)
class TickerImage:
    """The strip, already repeated and with its band, in the folder of the overlay. The band fills the whole
    image, so nobody can tell that it also moves."""

    name: str
    y: int
    # Of a single strip, in pixels of the video. Not rounded: the error would add up at every turn.
    period: float
    # In pixels per second.
    speed: float
    runs: tuple[TickerRun, ...]

    @property
    def input_args(self) -> tuple[str, ...]:
        # A single frame, that `overlay` repeats: with `-loop` it would be read again for every frame.
        return ("-i", self.name)

    def filter(self, source: str, base: str, output: str, label: str) -> str:
        """As that of `FramesImages`."""
        # In whole ticks, so that it does not appear a frame early or late.
        now = f"st(0,round(t*{_TICKS_PER_SECOND}))"
        seen = "+".join(_seen(run) for run in self.runs)
        elapsed = "+".join(f"{_seen(run)}*{_elapsed(run)}" for run in self.runs)
        moved = f"({elapsed})*{self.speed:.12g}/{_TICKS_PER_SECOND}"
        # No `shortest`: its only frame would end the video.
        return (
            f"{source}format=rgba[{label}];"
            f"{base}[{label}]overlay=x='{now};-mod({moved},{self.period:.12g})':"
            f"y={self.y}:format=yuv420:eof_action=repeat:enable='{now};{seen}'{output}"
        )


SponsorImages = FramesImages | TickerImage


def _seen(run: TickerRun) -> str:
    """1 while it is shown; otherwise, 0. The current tick is in the variable 0."""
    start = run.from_ms * _TICKS_PER_MS
    if run.duration_ms is None:
        return f"gte(ld(0),{start})"
    duration = run.duration_ms * _TICKS_PER_MS
    if run.count == 1:
        return f"gte(ld(0),{start})*lt(ld(0),{start + duration})"
    end = start + run.count * run.every_ms * _TICKS_PER_MS
    return f"gte(ld(0),{start})*lt(ld(0),{end})*lt({_elapsed(run)},{duration})"


def _elapsed(run: TickerRun) -> str:
    """Ticks since it last appeared."""
    elapsed = f"(ld(0)-{run.from_ms * _TICKS_PER_MS})"
    return elapsed if run.count == 1 else f"mod({elapsed},{run.every_ms * _TICKS_PER_MS})"


def prepare_sponsors(
    pieces: Sequence[SponsorPiece], video: VideoInfo, folder: Path
) -> tuple[SponsorImages, ...]:
    """Writes the images and the lists in an existing folder. From the lowest piece to the highest."""
    return tuple(
        _prepare_ticker(piece, number, video, folder)
        if isinstance(piece, SponsorTicker)
        else _prepare_frames(piece, number, video, folder)
        for number, piece in enumerate(pieces, 1)
    )


# --- Still pieces ---

# What is seen: so many steps of the way from the first image to the second. `None` is nothing.
_Mix = tuple[str | None, str | None, int]
_FULL = _FADE_STEPS + 1


def _mix(first: str | None, second: str | None, step: int) -> _Mix:
    """The same one for a step and for its opposite on the way back, so that the image is reused."""
    if first is not None and (second is None or second < first):
        return (second, first, _FULL - step)
    return (first, second, step)


def frames_changes(states: Sequence[OverlayState], fade_ms: int) -> list[tuple[int, _Mix | None]]:
    """What is seen from each millisecond, with the fades. They start when the piece appears or changes, and
    end just when it disappears."""
    changes: dict[int, _Mix | None] = {0: None}
    shown: str | None = None
    for index, state in enumerate(states):
        start, frame = state.from_ms, state.frame
        if frame is None:
            changes[start] = shown = None
            continue
        following = states[index + 1] if index + 1 < len(states) else None
        fades_in = frame != shown
        fades_out = following is not None and following.frame is None
        fade = fade_ms
        if following is not None:
            # If it is shown for too short a time, it fades faster.
            duration = following.from_ms - start
            fade = min(fade, duration // 2 if fades_in and fades_out else duration)
        if fade < _FADE_STEPS:
            fade = 0
        full: _Mix = (None, frame, _FULL)
        if fades_in and fade:
            for step in range(_FADE_STEPS):
                changes[start + fade * step // _FADE_STEPS] = _mix(shown, frame, step + 1)
            changes[start + fade] = full
        else:
            changes[start] = full
        if fades_out and fade:
            for step in range(_FADE_STEPS):
                at = following.from_ms - fade + fade * step // _FADE_STEPS
                changes[at] = _mix(frame, None, step + 1)
        shown = frame
    return list(changes.items())


def _prepare_frames(piece: SponsorFrames, number: int, video: VideoInfo, folder: Path) -> FramesImages:
    place = place_scoreboard(piece, video.width, video.height)
    size = (place.width, place.height)
    # Nothing is also an image of that size: if it changed, FFmpeg would start the filters again.
    drawn = {None: transparent(*size)} | {name: rasterize(svg, *size) for name, svg in piece.frames.items()}
    names: dict[_Mix | None, str] = {}

    def image_name(mix: _Mix | None) -> str:
        if mix not in names:
            first, second, step = mix or (None, None, _FULL)
            png = drawn[second] if step == _FULL else mixed(drawn[first], drawn[second], step / _FULL, *size)
            name = f"sponsor-{number}-{len(names):04}.png"
            (folder / name).write_bytes(png)
            names[mix] = name
        return names[mix]

    changes = [(from_ms, image_name(mix)) for from_ms, mix in frames_changes(piece.states, piece.fade_ms)]
    list_name = f"sponsor-{number}.ffconcat"
    content = image_list(changes, video.duration_ms)
    (folder / list_name).write_text(content, encoding="utf-8", newline="\n")
    return FramesImages(list_name, place.x, place.y)


# --- Ticker ---


def _prepare_ticker(piece: SponsorTicker, number: int, video: VideoInfo, folder: Path) -> TickerImage:
    unit = video_unit(video.width, video.height)
    period = piece.width * unit
    height = min(video.height, max(1, math.floor(piece.height * unit + 0.5)))
    top = 0 if piece.edge == "top" else video.height - height
    _, y, _, odd = even_position(0, top)
    # It still fills the video when the first strip is about to leave it.
    width = video.width + math.ceil(period) + 2
    png = rasterize_strip(piece.strip, period, width, height, odd, piece.color, piece.opacity)
    name = f"sponsor-{number}.png"
    (folder / name).write_bytes(png)
    return TickerImage(name, y, period, piece.speed * video.width, ticker_runs(piece.intervals))


def ticker_runs(intervals: Sequence[tuple[int, int | None]]) -> tuple[TickerRun, ...]:
    """The regular ones together: one by one, those of a long video would make the command too long."""
    runs: list[TickerRun] = []
    for from_ms, to_ms in intervals:
        duration = None if to_ms is None else to_ms - from_ms
        last = runs[-1] if runs else None
        if last and duration is not None and last.duration_ms == duration:
            every = from_ms - last.from_ms if last.count == 1 else last.every_ms
            if from_ms == last.from_ms + last.count * every:
                runs[-1] = TickerRun(last.from_ms, duration, every, last.count + 1)
                continue
        runs.append(TickerRun(from_ms, duration))
    return tuple(runs)
