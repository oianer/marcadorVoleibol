"""Where the scoreboard goes in the video (D8). Same calculation as web/src/domain/scoreboard-placement.ts:
the cases in which both must agree are in fixtures/placement.json."""

import math
from dataclasses import dataclass

from .project_package import ProjectPackage

# Short side of the video, in design units.
_DESIGN_SHORT_SIDE = 1080


@dataclass(frozen=True)
class Placement:
    """In pixels of the video."""

    x: int
    y: int
    width: int
    height: int


def place_scoreboard(package: ProjectPackage, video_width: int, video_height: int) -> Placement:
    unit = min(video_width, video_height) / _DESIGN_SHORT_SIDE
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
