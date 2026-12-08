import subprocess
from fractions import Fraction

import pytest

from volleyscore_renderer.errors import RendererError
from volleyscore_renderer.video_info import probe_video

TONE = ("-f", "lavfi", "-i", "sine=duration=2")
# From 25 to 12.5 fps after one second.
VFR = ("-vf", "select='lt(t,1)+not(mod(n,2))'", "-fps_mode", "vfr")


@pytest.mark.parametrize("extension", ["mp4", "mov", "mkv", "mts", "avi"])
@pytest.mark.parametrize("rate", ["25", "30000/1001", "30", "50", "60"])
def test_constant_frame_rate(make_video, tools, extension, rate):
    # AVI does not store the instants of reordered frames.
    options = ("-bf", "0") if extension == "avi" else ()
    info = probe_video(make_video(f"a.{extension}", *options, rate=rate, seconds=3), tools)

    assert (info.width, info.height, info.rotation) == (64, 36, 0)
    assert float(info.frame_rate) == pytest.approx(float(Fraction(rate)), rel=0.001)
    assert info.duration_ms == pytest.approx(3000, abs=50)
    assert not info.variable_frame_rate
    assert not info.hdr
    assert not info.deep_color
    assert info.square_pixels
    assert not info.interlaced
    assert info.audio_codecs == ()


@pytest.mark.parametrize("extension", ["mp4", "mkv"])
def test_long_constant_frame_rate(make_video, tools, extension):
    info = probe_video(make_video(f"a.{extension}", rate="30000/1001", seconds=40), tools)
    assert not info.variable_frame_rate
    assert info.duration_ms == pytest.approx(40000, abs=50)


@pytest.mark.parametrize("extension", ["mp4", "mkv"])
def test_variable_frame_rate(make_video, tools, extension):
    assert probe_video(make_video(f"a.{extension}", *VFR), tools).variable_frame_rate


@pytest.mark.parametrize("change", [15, 29])
def test_frame_rate_that_changes_outside_the_samples(make_video, tools, change):
    select = f"select='lt(t,{change})+not(mod(n,2))'"
    video = make_video("a.mp4", "-vf", select, "-fps_mode", "vfr", seconds=40)
    assert probe_video(video, tools).variable_frame_rate


@pytest.mark.parametrize("degrees, size", [(90, (36, 64)), (-90, (36, 64)), (180, (64, 36))])
def test_rotated(make_video, tools, tmp_path, degrees, size):
    rotated = tmp_path / "rotated.mp4"
    subprocess.run(
        [tools.ffmpeg, "-v", "error", "-display_rotation", str(degrees), "-i", make_video("a.mp4"),
         "-c", "copy", rotated],
        check=True,
    )  # fmt: skip

    info = probe_video(rotated, tools)

    assert (info.width, info.height) == size
    assert info.rotation == degrees % 360


def test_audio(make_video, tools):
    aac = make_video("a.mp4", "-c:a", "aac", inputs=TONE)
    pcm = make_video("a.mov", "-c:a", "pcm_s16le", inputs=TONE)
    assert probe_video(aac, tools).audio_codecs == ("aac",)
    assert probe_video(pcm, tools).audio_codecs == ("pcm_s16le",)


def test_video_is_not_the_first_stream(make_video, tools):
    video = make_video("a.mkv", "-map", "1:a", "-map", "0:v", inputs=TONE)
    assert probe_video(video, tools).stream_index == 1


def test_non_square_pixels(make_video, tools):
    assert not probe_video(make_video("a.mp4", "-vf", "setsar=4/3"), tools).square_pixels


# Matroska says it differently from the others.
@pytest.mark.parametrize("extension", ["mp4", "mov", "mkv", "mts", "avi"])
@pytest.mark.parametrize("order", ["tff", "bff"])
def test_interlaced(make_video, tools, extension, order):
    video = make_video(f"a.{extension}", "-vf", f"setfield={order}", "-flags", "+ildct+ilme", "-bf", "0")
    assert probe_video(video, tools).interlaced


@pytest.mark.parametrize("transfer, hdr", [("smpte2084", True), ("arib-std-b67", True), ("bt709", False)])
def test_ten_bits_and_hdr(make_video, tools, transfer, hdr):
    info = probe_video(
        make_video("a.mp4", "-pix_fmt", "yuv420p10le", "-vf", f"setparams=color_trc={transfer}"), tools
    )
    assert info.hdr == hdr
    assert info.deep_color


def test_path_with_special_characters(make_video, tools, tmp_path):
    folder = tmp_path / "Temporada 26" / "Peñón %03d"
    folder.mkdir(parents=True)
    video = make_video("a.mp4").rename(folder / "-Vídeo ñ 100%.mp4")
    assert probe_video(video, tools).width == 64


# --- Rejected ---


def error_of(path, tools):
    with pytest.raises(RendererError) as caught:
        probe_video(path, tools)
    return str(caught.value)


@pytest.mark.parametrize("content", [b"", b"\x00" * 5000, b"text\n" * 500])
def test_not_a_video(tmp_path, tools, content):
    path = tmp_path / "a.mp4"
    path.write_bytes(content)
    assert "No se puede leer el vídeo" in error_of(path, tools)


def test_text_file(tmp_path, tools):
    path = tmp_path / "a.txt"
    path.write_text("text\n" * 500)
    assert "no es un vídeo" in error_of(path, tools)


def test_missing(tmp_path, tools):
    assert "No se encuentra" in error_of(tmp_path / "missing.mp4", tools)


def test_truncated(make_video, tools):
    path = make_video("a.mp4")
    path.write_bytes(path.read_bytes()[:3000])
    assert "No se puede leer el vídeo" in error_of(path, tools)


def test_header_without_frames(make_video, tools):
    path = make_video("a.mp4", "-movflags", "+faststart")
    content = path.read_bytes()
    path.write_bytes(content[: content.index(b"mdat") + 4])
    assert "No se puede leer el vídeo" in error_of(path, tools)


def test_only_audio(make_video, tools):
    assert "no contiene vídeo" in error_of(make_video("a.m4a", "-map", "1:a", inputs=TONE), tools)


def test_song_with_cover(make_video, tools):
    path = make_video(
        "a.m4a", "-map", "1:a", "-map", "0:v", "-c:v", "png", "-pix_fmt", "rgb24", "-frames:v", "1",
        "-disposition:v", "attached_pic", "-f", "mp4", inputs=TONE,
    )  # fmt: skip
    assert "no contiene vídeo" in error_of(path, tools)


@pytest.mark.parametrize("name, codec", [("a.png", "png"), ("a.jpg", "mjpeg")])
def test_picture(make_video, tools, name, codec):
    path = make_video(name, "-c:v", codec, "-pix_fmt", "rgb24" if codec == "png" else "yuvj420p",
                      "-frames:v", "1", "-update", "1")  # fmt: skip
    assert "no es un vídeo" in error_of(path, tools)
