"""Scoreboards whose state can be read back from the pixels of a video."""

from volleyscore_renderer.project_package import (
    SCREEN_HEIGHT,
    SCREEN_WIDTH,
    Intro,
    IntroScreen,
    OverlayState,
    ProjectPackage,
)

# The number of the state, in binary, and a last cell that is always on.
BITS = 7
CELL = 16
WIDTH, HEIGHT = CELL * (BITS + 1), CELL
# State that is read when the scoreboard is not visible.
HIDDEN = None


def svg(content: str, width: int = WIDTH, height: int = HEIGHT) -> str:
    size = f'width="{width}" height="{height}" viewBox="0 0 {width} {height}"'
    return f'<svg xmlns="http://www.w3.org/2000/svg" {size}>{content}</svg>'


def make_project(times=(0,), **changes) -> ProjectPackage:
    """One state per time. Placed at (0, 0) at 1:1 in a video whose short side is 1080."""
    states, frames = [], {}
    for number, time in enumerate(times):
        name = f"overlay/frames/{number + 1:04}.svg"
        states.append(OverlayState(time, name))
        frames[name] = _numbered(number)
    values = {
        "name": "Test", "width": WIDTH, "height": HEIGHT, "anchor": "top-left", "offset_x": 0,
        "offset_y": 0, "scale": 1, "states": tuple(states), "end_ms": None, "frames": frames,
    }  # fmt: skip
    return ProjectPackage(**values | changes)


def screen(color: str) -> str:
    """An intro screen of a single color."""
    size = f'width="{SCREEN_WIDTH}" height="{SCREEN_HEIGHT}"'
    return f'<svg xmlns="http://www.w3.org/2000/svg" {size}><rect x="0" y="0" {size} fill="{color}"/></svg>'


def screen_part(color: str, top: int) -> str:
    """An intro screen that only paints from `top` down: transparent above."""
    size = f'width="{SCREEN_WIDTH}" height="{SCREEN_HEIGHT}"'
    rect = f'<rect x="0" y="{top}" width="{SCREEN_WIDTH}" height="{SCREEN_HEIGHT - top}" fill="{color}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" {size}>{rect}</svg>'


def make_intro(*durations_ms: int, color: str = "#000000", background: str = "#000000") -> Intro:
    return Intro(background, tuple(IntroScreen(screen(color), duration) for duration in durations_ms))


def _numbered(number: int) -> str:
    cells = [number >> bit & 1 for bit in range(BITS)] + [1]
    colors = ["#ffffff" if on else "#000000" for on in cells]
    return svg("".join(
        f'<rect x="{index * CELL}" y="0" width="{CELL}" height="{CELL}" fill="{color}"/>'
        for index, color in enumerate(colors)
    ))  # fmt: skip


def read_state(gray: bytes, stride: int) -> int | None:
    """From the luminance of a frame, with the scoreboard at (0, 0) at 1:1, over a gray video."""
    cells = [gray[CELL // 2 * stride + index * CELL + CELL // 2] for index in range(BITS + 1)]
    if all(100 < cell < 156 for cell in cells):
        return HIDDEN
    assert all(cell < 40 or cell > 215 for cell in cells) and cells[-1] > 215, cells
    return sum((cell > 215) << bit for bit, cell in enumerate(cells[:-1]))
