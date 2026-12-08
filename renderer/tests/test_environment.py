"""Checks that the tools the renderer is built on work on this machine.

A missing tool is a failure, not a skip: otherwise CI could pass without testing anything.
"""

import io
import shutil
import subprocess
import sys
from pathlib import Path

import pytest
import resvg_py
from PIL import Image

import volleyscore_renderer

FONTS = Path(__file__).resolve().parents[2] / "fonts"
FAMILIES = ["Inter", "Oswald", "Barlow Condensed", "Rajdhani"]


def run(program: str, *args: str) -> str:
    path = shutil.which(program)
    assert path, f"{program} is not in the PATH"
    return subprocess.run([path, *args], capture_output=True, check=True, encoding="utf-8", timeout=60).stdout


def test_python_version():
    assert sys.version_info[:2] == (3, 12)


def test_package_is_importable():
    assert volleyscore_renderer.__version__


@pytest.mark.parametrize("family", FAMILIES)
def test_resvg_draws_text_with_the_bundled_fonts_on_a_transparent_background(family):
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40">'
        f'<text x="4" y="30" font-family="{family}" font-size="28" fill="#ffffff">Ñ 25</text>'
        "</svg>"
    )
    fonts = [str(path) for path in sorted(FONTS.rglob("*.ttf"))]

    png = resvg_py.svg_to_bytes(svg_string=svg, skip_system_fonts=True, font_files=fonts)

    image = Image.open(io.BytesIO(bytes(png))).convert("RGBA")
    assert image.size == (120, 40)
    assert image.getpixel((119, 0))[3] == 0
    assert image.getchannel("A").getextrema() == (0, 255)


@pytest.mark.parametrize("encoder", ["libx264", "prores_ks", "aac"])
def test_ffmpeg_has_the_encoder(encoder):
    rows = [line.split() for line in run("ffmpeg", "-hide_banner", "-encoders").splitlines()]
    assert encoder in [row[1] for row in rows if len(row) > 1]


def test_ffmpeg_encodes_a_video_that_ffprobe_can_read(tmp_path):
    video = tmp_path / "synthetic.mp4"

    run("ffmpeg", "-v", "error", "-f", "lavfi", "-i", "testsrc2=size=64x36:rate=25:duration=1",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", str(video))

    probed = run("ffprobe", "-v", "error", "-select_streams", "v:0", "-count_frames",
                 "-show_entries", "stream=width,height,nb_read_frames", "-of", "csv=p=0", str(video))
    assert probed.strip() == "64,36,25"
