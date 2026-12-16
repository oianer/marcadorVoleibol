"""Where the scoreboard goes in the video (D8). Same calculation as web/src/domain/scoreboard-placement.ts:
the cases in which both must agree are in fixtures/placement.json."""

import math
from dataclasses import dataclass
from typing import Protocol

# Short side of the video, in design units.
_DESIGN_SHORT_SIDE = 1080


@dataclass(frozen=True)
class Placement:
    """In pixels of the video."""

    x: int
    y: int
    width: int
    height: int


class Placed(Protocol):
    """What has a place in the video: the scoreboard or a sponsor piece."""

    @property
    def width(self) -> int: ...
    @property
    def height(self) -> int: ...
    @property
    def anchor(self) -> str: ...
    @property
    def offset_x(self) -> float: ...
    @property
    def offset_y(self) -> float: ...
    @property
    def scale(self) -> float: ...


def video_unit(video_width: int, video_height: int) -> float:
    """Pixels of a design unit."""
    return min(video_width, video_height) / _DESIGN_SHORT_SIDE


def even_position(x: int, y: int) -> tuple[int, int, int, int]:
    """The even position up to that one, and what is left to it, 0 or 1: `overlay` only places at even
    positions, because the color has half the resolution."""
    return x - x % 2, y - y % 2, x % 2, y % 2


def place_scoreboard(package: Placed, video_width: int, video_height: int) -> Placement:
    unit = video_unit(video_width, video_height)
    # The position does not affect the size.
    factor = min(unit * package.scale, video_width / package.width, video_height / package.height)
    width = max(1, _round(package.width * factor))
    height = max(1, _round(package.height * factor))
    vertical, horizontal = package.anchor.split("-")
    return Placement(
        x=_offset(horizontal, video_width, width, package.offset_x),
        y=_offset(vertical, video_height, height, package.offset_y),
        width=width,
        height=height,
    )


def _offset(anchor: str, total: int, length: int, percent: float) -> int:
    free = total - length
    # If it would stick out, it stays at the opposite edge.
    distance = min(_round(total * percent / 100), free)
    if anchor in ("left", "top"):
        return distance
    if anchor in ("right", "bottom"):
        return free - distance
    return _round(free / 2)


def _round(value: float) -> int:
    """Halves go up, as in the web; `round` takes them to the even number."""
    return math.floor(value + 0.5)
