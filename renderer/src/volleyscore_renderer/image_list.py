"""Lists of images with the milliseconds each one lasts, for FFmpeg: one input however long the video is."""

from collections.abc import Sequence

# The last image must outlast the video, whose declared duration may be wrong.
_EXTRA_MS = 3_600_000


def list_args(name: str) -> tuple[str, ...]:
    """The input of a list, to be run in its folder."""
    # "Safe" lists, which is not needed for ours, cannot have options.
    return ("-protocol_whitelist", "file", "-f", "concat", "-safe", "0", "-i", name)


def image_list(changes: Sequence[tuple[int, str]], video_ms: int) -> str:
    """The content of the list, from which image is seen from each millisecond, starting at 0."""
    last_ms, last_image = changes[-1]
    changes = [*changes, (max(last_ms, video_ms) + _EXTRA_MS, last_image)]
    lines = ["ffconcat version 1.0"]
    for index, (from_ms, image) in enumerate(changes):
        # Otherwise images have 25 frames per second and the times are rounded to 40 ms.
        lines += [f"file {image}", "option framerate 1000"]
        if index + 1 < len(changes):
            lines.append(f"duration {changes[index + 1][0] - from_ms}ms")
    return "\n".join(lines) + "\n"
