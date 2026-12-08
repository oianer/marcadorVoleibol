"""From the package exported by the web and a video to the finished MP4, as the program does it.

The sample project is that of web/src/export/sample-project.testing.ts; the tests of the web check that
`match.zip` is what it exports.
"""

import io
import re
import subprocess
from fractions import Fraction
from types import SimpleNamespace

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
BACKGROUND = (0x30, 0x60, 0xA0)
# Of the active design: 315x234, scale 1.25, bottom right, at 2.5 % and 5 %; short side of 1080.
X, Y, W, H = 493, 245, 131, 97
# From each millisecond: sets and points of each team, whether A serves and the team of the time-out
# notice. `None`: no scoreboard.
TIMELINE = [
    (0, None),
    (2_000, ((0, 0), (1, 0), True, None)),
    (10_000, ((0, 1), (1, 0), True, None)),
    (18_500, ((0, 1), (1, 1), False, None)),
    # Two points at once, the last one of A.
    (25_033, ((0, 2), (1, 2), True, None)),
    # A asks for a time-out; the notice lasts until the next point.
    (27_000, ((0, 2), (1, 2), True, "ÑUÑ")),
    (30_000, ((0, 2), (1, 2), False, "ÑUÑ")),
    (35_000, ((0, 24), (1, 22), False, "ÑUÑ")),
    (40_000, ((1, 25), (1, 22), True, None)),
    (45_000, ((1, 0), (1, 0), False, None)),
    (48_000, ((1, 0), (1, 0), True, None)),
    (50_000, ((1, 0), (1, 0), False, None)),
    (55_000, None),
]
# Of the luminance, out of 255.
TOLERANCE = 3


def meaning(svg):
    """What a scoreboard says, in the terms of `TIMELINE`."""
    texts = re.findall(r">([^<>]+)</text>", svg)
    name_a, sets_a, points_a, name_b, sets_b, points_b, *notice = texts
    assert (name_a, name_b) == ("ÑUÑ", "TIG")
    # The ball is drawn after the name of who serves.
    (ball,) = re.findall(r'<rect [^>]*rx="7.2"', svg)
    serves_a = svg.index(ball) < svg.index(">TIG<")
    team = notice[0].removeprefix("TIEMPO MUERTO · ") if notice else None
    return (int(sets_a), int(points_a)), (int(sets_b), int(points_b)), serves_a, team


@pytest.fixture(scope="module")
def result(tools, tmp_path_factory):
    folder = tmp_path_factory.mktemp("partido")
    original = folder / "original.mp4"
    color = "0x{:02x}{:02x}{:02x}".format(*BACKGROUND)
    subprocess.run(
        [tools.ffmpeg, "-v", "error",
         "-f", "lavfi",
         "-i", f"color={color}:size={WIDTH}x{HEIGHT}:rate={RATE}:duration={SECONDS},format=gbrp",
         "-f", "lavfi", "-i", f"testsrc2=size=320x180:rate={RATE}:duration={SECONDS},format=gbrp",
         "-f", "lavfi", "-i", f"aevalsrc='sin(2*PI*(300+20*t)*t)':s=48000:d={SECONDS}",
         # A picture that moves, away from the scoreboard.
         "-filter_complex", "[0][1]overlay=format=gbrp,scale=out_color_matrix=bt709:out_range=tv,"
         "format=yuv420p,setparams=colorspace=bt709[v]", "-map", "[v]", "-map", "2",
         "-c:v", "libx264", "-preset", "ultrafast", "-crf", "15", "-c:a", "aac", original],
        check=True, stdin=subprocess.DEVNULL, timeout=120,
    )  # fmt: skip
    before = digest(original)

    checks = check_inputs(FIXTURES / "match.zip", original, lambda: tools)
    assert checks.errors == checks.warnings == ()
    job = RenderJob(
        checks.package, checks.video, checks.tools, folder, "Final - marcador", quality=FAST
    )
    mp4 = render(job).file
    return SimpleNamespace(package=checks.package, original=original, before=before, mp4=mp4)


@pytest.fixture(scope="module")
def pictures(result):
    """RGBA of what has to be seen at each moment of `TIMELINE`."""
    drawn = {meaning(svg): rasterize(svg, W, H) for svg in result.package.frames.values()}
    assert set(drawn) == {said for _, said in TIMELINE if said}
    images = {said: Image.open(io.BytesIO(png)).convert("RGBA") for said, png in drawn.items()}
    return {None: Image.new("RGBA", (W, H))} | images


def luminance(picture):
    """Over the background, as it is stored in the video."""
    image = Image.new("RGBA", picture.size, BACKGROUND)
    image.alpha_composite(picture)
    factor = 219 / 255
    return image.convert("RGB").convert("L", (0.2126 * factor, 0.7152 * factor, 0.0722 * factor, 16))


def difference(a, b):
    return ImageStat.Stat(ImageChops.difference(a, b)).mean[0]


def seen(tools, pictures, inputs, video):
    """What the scoreboard of each frame says: the picture that it resembles most."""
    expected = {said: luminance(picture) for said, picture in pictures.items()}
    raw = subprocess.run(
        [tools.ffmpeg, "-v", "error", *inputs, "-filter_complex",
         f"{video}extractplanes=y,crop={W}:{H}:{X}:{Y}[out]", "-map", "[out]",
         "-fps_mode", "passthrough", "-f", "rawvideo", "-"],
        check=True, capture_output=True, timeout=300,
    ).stdout  # fmt: skip
    found = []
    for at in range(0, len(raw), W * H):
        image = Image.frombytes("L", (W, H), raw[at : at + W * H])
        distances = {said: difference(image, picture) for said, picture in expected.items()}
        best = min(distances, key=distances.get)
        assert distances[best] < TOLERANCE, f"frame {len(found)}: {distances}"
        found.append(best)
    return found


def said_at(instant):
    return [said for from_ms, said in TIMELINE if from_ms <= instant * 1000][-1]


def test_times_of_the_mp4(result, pictures, tools):
    times = instants(result.original, tools)
    assert len(times) == 1799
    found = seen(tools, pictures, ("-i", result.mp4), "[0:v]")
    assert found == [said_at(time) for time in times]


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
