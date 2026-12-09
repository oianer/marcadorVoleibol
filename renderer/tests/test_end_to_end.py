"""From the package exported by the web and a video to the finished MP4, as the program does it.

The projects are those of web/src/export/sample-project.testing.ts; the tests of the web check that the
packages are what it exports.
"""

import io
import re
import subprocess
from fractions import Fraction
from types import SimpleNamespace
from typing import NamedTuple

import pytest
from PIL import Image, ImageChops, ImageStat

from conftest import FIXTURES
from test_render_job import audio_packets, digest, instants, streams
from volleyscore_renderer.composition import FAST
from volleyscore_renderer.preflight import check_inputs
from volleyscore_renderer.rasterizer import rasterize
from volleyscore_renderer.render_job import RenderJob, render

WIDTH, HEIGHT = 640, 360
RATE = "30000/1001"
SECONDS = 60
# Size of the picture that moves, at the top left.
MOVING = (320, 180)
BACKGROUND = (0x30, 0x60, 0xA0)


class Case(NamedTuple):
    file: str
    # The picture in the video: left, top, width and height.
    area: tuple[int, int, int, int]
    # The scoreboard alone, without the notice, at 3 seconds.
    board: tuple[int, int, int, int]
    # From each millisecond: sets, results and points of each team, whether A serves, their time-outs and
    # the notice. `None`: no scoreboard.
    timeline: list


MATCH = Case(
    "match.zip",
    # 315x234, scale 1.25, bottom right, at 2.5 % and 5 %; short side of 1080.
    (493, 245, 131, 97),
    (493, 265, 131, 77),
    [
        (0, None),
        (2_000, ((0, 0), (1, 0), True, (0, 0), None)),
        (10_000, ((0, 1), (1, 0), True, (0, 0), None)),
        (18_500, ((0, 1), (1, 1), False, (0, 0), None)),
        # Two points at once, the last one of A.
        (25_033, ((0, 2), (1, 2), True, (0, 0), None)),
        # A asks for a time-out; the notice lasts until the next point.
        (27_000, ((0, 2), (1, 2), True, (1, 0), "TIEMPO MUERTO · ÑUÑ")),
        (30_000, ((0, 2), (1, 2), False, (1, 0), "TIEMPO MUERTO · ÑUÑ")),
        (35_000, ((0, 24), (1, 22), False, (1, 0), "TIEMPO MUERTO · ÑUÑ")),
        (40_000, ((1, 25), (1, 22), True, (1, 0), None)),
        (45_000, ((1, 0), (1, 0), False, (0, 0), None)),
        (48_000, ((1, 0), (1, 0), True, (0, 0), None)),
        (50_000, ((1, 0), (1, 0), False, (0, 0), None)),
        (55_000, None),
    ],
)
LAST_SET = Case(
    "last-set.zip",
    # 473x230, dropped with its corner at (380, 61), with the notice below.
    (380, 61, 158, 77),
    (380, 61, 158, 60),
    [
        (0, None),
        (2_000, ((2, 25, 22, 25, 23), (1, 21, 25, 19, 18), False, (1, 0), None)),
        # Nothing happens afterwards: the notice lasts 30 seconds.
        (5_000, ((2, 25, 22, 25, 23), (1, 21, 25, 19, 18), False, (1, 1), "TIEMPO MUERTO · TIG")),
        (35_000, ((2, 25, 22, 25, 23), (1, 21, 25, 19, 18), False, (1, 1), None)),
        (38_000, ((2, 25, 22, 25, 23), (1, 21, 25, 19, 19), False, (1, 1), None)),
        (40_000, ((2, 25, 22, 25, 23), (1, 21, 25, 19, 19), False, (2, 1), "TIEMPO MUERTO · ÑUÑ")),
        (44_000, ((2, 25, 22, 25, 24), (1, 21, 25, 19, 19), True, (2, 1), None)),
        (46_000, ((2, 25, 22, 25, 24), (1, 21, 25, 19, 19), True, (2, 2), "TIEMPO MUERTO · TIG")),
        # The end of the match: the last set is shown as the others.
        (50_000, ((3, 25, 22, 25, 25), (1, 21, 25, 19, 19), True, (2, 2), "FIN DEL PARTIDO")),
    ],
)
# Of the luminance, out of 255.
TOLERANCE = 3


def meaning(svg):
    """What a scoreboard says, in the terms of `Case.timeline`."""
    texts = re.findall(r">([^<>]+)</text>", svg)
    at = texts.index("TIG")
    assert texts[0] == "ÑUÑ"
    notice = None if texts[-1].isdigit() else texts.pop()
    numbers = [tuple(map(int, texts[1:at])), tuple(map(int, texts[at + 1 :]))]
    start_b = svg.index(">TIG<")
    # The ball is drawn after the name of who serves.
    (ball,) = re.findall(r'<rect [^>]*rx="7.2"', svg)
    # The marks are the only squares; those that have not been used are faded. Those of A go first.
    marks = re.findall(r"<rect (?![^>]*rx=)[^>]*>", svg)
    lit = ["opacity" not in mark for mark in marks]
    timeouts = sum(lit[: len(lit) // 2]), sum(lit[len(lit) // 2 :])
    return *numbers, svg.index(ball) < start_b, timeouts, notice


@pytest.fixture(scope="module", params=[MATCH, LAST_SET], ids=lambda case: case.file)
def result(request, tools, tmp_path_factory):
    case = request.param
    folder = tmp_path_factory.mktemp("partido")
    original = folder / "original.mp4"
    color = "0x{:02x}{:02x}{:02x}".format(*BACKGROUND)
    subprocess.run(
        [tools.ffmpeg, "-v", "error",
         "-f", "lavfi",
         "-i", f"color={color}:size={WIDTH}x{HEIGHT}:rate={RATE}:duration={SECONDS},format=gbrp",
         "-f", "lavfi",
         "-i", f"testsrc2=size={MOVING[0]}x{MOVING[1]}:rate={RATE}:duration={SECONDS},format=gbrp",
         "-f", "lavfi", "-i", f"aevalsrc='sin(2*PI*(300+20*t)*t)':s=48000:d={SECONDS}",
         # A picture that moves, away from the scoreboard.
         "-filter_complex", "[0][1]overlay=format=gbrp,scale=out_color_matrix=bt709:out_range=tv,"
         "format=yuv420p,setparams=colorspace=bt709[v]", "-map", "[v]", "-map", "2",
         "-c:v", "libx264", "-preset", "ultrafast", "-crf", "15", "-c:a", "aac", original],
        check=True, stdin=subprocess.DEVNULL, timeout=120,
    )  # fmt: skip
    before = digest(original)

    checks = check_inputs(FIXTURES / case.file, original, lambda: tools)
    assert checks.errors == checks.warnings == ()
    job = RenderJob(
        checks.package, checks.video, checks.tools, folder, "Final", quality=FAST
    )
    mp4 = render(job).file
    return SimpleNamespace(case=case, package=checks.package, original=original, before=before, mp4=mp4)


@pytest.fixture(scope="module")
def pictures(result):
    """RGBA of what has to be seen at each moment of the timeline."""
    _, _, width, height = result.case.area
    drawn = {meaning(svg): rasterize(svg, width, height) for svg in result.package.frames.values()}
    assert set(drawn) == {said for _, said in result.case.timeline if said}
    images = {said: Image.open(io.BytesIO(png)).convert("RGBA") for said, png in drawn.items()}
    return {None: Image.new("RGBA", (width, height))} | images


def luminance(picture):
    """Over the background, as it is stored in the video."""
    image = Image.new("RGBA", picture.size, BACKGROUND)
    image.alpha_composite(picture)
    factor = 219 / 255
    return image.convert("RGB").convert("L", (0.2126 * factor, 0.7152 * factor, 0.0722 * factor, 16))


def difference(a, b):
    return ImageStat.Stat(ImageChops.difference(a, b)).mean[0]


def seen(tools, pictures, area, inputs, video):
    """What the scoreboard of each frame says: the picture that it resembles most."""
    x, y, width, height = area
    expected = {said: luminance(picture) for said, picture in pictures.items()}
    raw = subprocess.run(
        [tools.ffmpeg, "-v", "error", *inputs, "-filter_complex",
         f"{video}extractplanes=y,crop={width}:{height}:{x}:{y}[out]", "-map", "[out]",
         "-fps_mode", "passthrough", "-f", "rawvideo", "-"],
        check=True, capture_output=True, timeout=300,
    ).stdout  # fmt: skip
    found = []
    for at in range(0, len(raw), width * height):
        image = Image.frombytes("L", (width, height), raw[at : at + width * height])
        distances = {said: difference(image, picture) for said, picture in expected.items()}
        best = min(distances, key=distances.get)
        assert distances[best] < TOLERANCE, f"frame {len(found)}: {distances}"
        found.append(best)
    return found


def said_at(case, instant):
    return [said for from_ms, said in case.timeline if from_ms <= instant * 1000][-1]


def test_times_of_the_mp4(result, pictures, tools):
    times = instants(result.original, tools)
    assert len(times) == 1799
    found = seen(tools, pictures, result.case.area, ("-i", result.mp4), "[0:v]")
    assert found == [said_at(result.case, time) for time in times]


def test_position(result, tools):
    """Where the picture has changed."""

    def frame(path):
        raw = subprocess.run(
            [tools.ffmpeg, "-v", "error", "-ss", "3", "-i", path, "-frames:v", "1",
             "-vf", "format=gray", "-f", "rawvideo", "-"],
            check=True, capture_output=True, timeout=60,
        ).stdout  # fmt: skip
        return Image.frombytes("L", (WIDTH, HEIGHT), raw)

    changed = ImageChops.difference(frame(result.original), frame(result.mp4)).point(lambda v: v > 30 and 255)
    # The picture that moves changes a little when it is compressed again.
    changed.paste(0, (0, 0, *MOVING))
    left, top, width, height = result.case.board
    expected = (left, top, left + width, top + height)
    assert changed.getbbox() == pytest.approx(expected, abs=1)


def test_instants(result, tools):
    old, new = instants(result.original, tools), instants(result.mp4, tools)
    assert len(new) == len(old)
    assert max(abs(a - b) for a, b in zip(old, new, strict=True)) < Fraction(1, 1000)


def test_audio(result, tools):
    (old,), (new,) = streams(result.original, tools, "audio"), streams(result.mp4, tools, "audio")
    assert new["codec_name"] == old["codec_name"] == "aac"
    assert float(new["duration"]) == pytest.approx(float(old["duration"]), abs=0.001)
    assert float(new["start_time"]) == pytest.approx(float(old["start_time"]), abs=0.001)
    packets = audio_packets(result.original, tools)
    assert len(packets) > 2000 and audio_packets(result.mp4, tools) == packets


def test_resolution(result, tools):
    for path in (result.original, result.mp4):
        (stream,) = streams(path, tools, "video")
        assert (stream["width"], stream["height"], stream["avg_frame_rate"]) == (WIDTH, HEIGHT, RATE)
        assert stream["nb_read_frames"] == "1799"


def test_original_untouched(result):
    assert digest(result.original) == result.before
    assert sorted(result.original.parent.iterdir()) == sorted([result.original, result.mp4])
