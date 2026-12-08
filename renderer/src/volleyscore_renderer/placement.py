"""Where the scoreboard goes in the video (D8). Same calculation as web/src/domain/scoreboard-placement.ts:
the cases in which both must agree are in fixtures/placement.json."""

import math
from dataclasses import dataclass

from .project_package import ProjectPackage

# Short side of the video, in design units.
_DESIGN_SHORT_SIDE = 1080
# Of its side of the video, so that there is always room.
_MAX_MARGIN = 0.45


@dataclass(frozen=True)
class Placement:
    """In pixels of the video."""

    x: int
    y: int
    width: int
    height: int


def place_scoreboard(package: ProjectPackage, video_width: int, video_height: int) -> Placement:
    unit = min(video_width, video_height) / _DESIGN_SHORT_SIDE
    margin_x = min(package.margin_x * unit, video_width * _MAX_MARGIN)
    margin_y = min(package.margin_y * unit, video_height * _MAX_MARGIN)
    factor = min(
        unit * package.scale,
        (video_width - margin_x * 2) / package.width,
        (video_height - margin_y * 2) / package.height,
    )
    width = max(1, _round(package.width * factor))
    height = max(1, _round(package.height * factor))
    vertical, horizontal = package.anchor.split("-")
    return Placement(
        x=_offset(horizontal, video_width, width, margin_x),
        y=_offset(vertical, video_height, height, margin_y),
        width=width,
        height=height,
    )


def _offset(anchor: str, total: int, length: int, margin: float) -> int:
    if anchor in ("left", "top"):
        return _round(margin)
    if anchor in ("right", "bottom"):
        return total - _round(margin) - length
    return _round((total - length) / 2)


def _round(value: float) -> int:
    """Halves go up, as in the web; `round` takes them to the even number."""
    return math.floor(value + 0.5)
