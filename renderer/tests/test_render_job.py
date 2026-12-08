"""Each scenario of the `video-composition` spec."""

import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from array import array
from dataclasses import replace
from fractions import Fraction
from pathlib import Path
from threading import Event
from types import SimpleNamespace

import pytest

from overlay_samples import make_project
from volleyscore_renderer import render_job
from volleyscore_renderer.composition import (
    BALANCED,
    FAST,
    HIGH,
    QUALITIES,
    audio_notices,
    estimate_mp4_bytes,
)
from volleyscore_renderer.errors import JobCancelled, RendererError
from volleyscore_renderer.render_job import MAKING_MOV, MAKING_MP4, RenderJob, render, space_warning
from volleyscore_renderer.result_check import check_result, original_end_ms
from volleyscore_renderer.video_info import probe_video

SIZE = "320x180"


def tone(seconds=2):
    return ("-f", "lavfi", "-i", f"sine=frequency=440:sample_rate=48000:duration={seconds}")


@pytest.fixture
def folder(tmp_path):
    folder = tmp_path / "Vídeos de Peñón"
    folder.mkdir()
    return folder


@pytest.fixture
def make_job(tools, folder):
    def make(path, **changes):
        values = {
            "package": make_project([0, 500, 1000]), "video": probe_video(path, tools), "tools": tools,
            "folder": folder, "name": "Final ñ %03d",
        }  # fmt: skip
        return RenderJob(**values | changes)

    return make


@pytest.fixture
def temporary(tmp_path, monkeypatch):
    """Where the temporary files of the job go."""
    path = tmp_path / "temp"
    path.mkdir()
    monkeypatch.setattr(tempfile, "tempdir", str(path))
    return path


@pytest.fixture
def long_video(make_video):
    """It takes several seconds to process."""
    return make_video("long.mp4", "-preset", "ultrafast", seconds=30, rate="30", size="1280x720")


def inspect(path, tools, *args):
    command = [tools.ffprobe, "-v", "error", "-of", "json", *args, path]
    return json.loads(subprocess.run(command, check=True, capture_output=True, encoding="utf-8").stdout)


def streams(path, tools, kind):
    data = inspect(path, tools, "-count_frames", "-show_streams")
    return [stream for stream in data["streams"] if stream["codec_type"] == kind]


def instants(path, tools):
    entries = "frame=pts_time:format=start_time"
    data = inspect(path, tools, "-select_streams", "v:0", "-show_entries", entries)
    start = Fraction(data["format"]["start_time"])
    return [Fraction(frame["pts_time"]) - start for frame in data["frames"]]


def audio_packets(path, tools):
    """Fingerprints of the encoded audio."""
    data = inspect(path, tools, "-select_streams", "a", "-show_packets", "-show_data_hash", "md5")
    return [packet["data_hash"] for packet in data["packets"]]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


# --- The video is preserved ---


@pytest.mark.parametrize("size, rate", [
    ("1920x1080", "50"), ("1080x1920", "30"), ("1280x720", "30000/1001"), ("3840x2160", "25"),
])  # fmt: skip
def test_preserves_the_video(make_video, make_job, tools, size, rate):
    original = make_video("a.mp4", "-preset", "ultrafast", "-c:a", "aac", rate=rate, size=size, inputs=tone())
    before = digest(original)
    (result,) = render(make_job(original)).files
    (old,), (new,) = streams(original, tools, "video"), streams(result, tools, "video")
    for key in ("width", "height", "avg_frame_rate", "nb_read_frames"):
        assert new[key] == old[key]
    assert (new["codec_name"], new["pix_fmt"]) == ("h264", "yuv420p")
    assert float(new["duration"]) == pytest.approx(float(old["duration"]), abs=0.001)
    assert digest(original) == before


@pytest.mark.parametrize("extension", ["mp4", "mov", "mkv", "mts"])
@pytest.mark.parametrize("variable", [False, True])
def test_preserves_the_instants(make_video, make_job, tools, extension, variable):
    options = ("-vf", "select='not(mod(n,3))+lt(mod(n,50),20)'", "-fps_mode", "vfr") if variable else ()
    original = make_video(f"a.{extension}", *options, "-c:a", "aac", seconds=5, size=SIZE, inputs=tone(5))
    (result,) = render(make_job(original)).files
    old, new = instants(original, tools), instants(result, tools)
    assert len(new) == len(old)
    assert max(abs(a - b) for a, b in zip(old, new, strict=True)) < Fraction(1, 1000)


def test_rotated(make_video, make_job, tools, tmp_path):
    original, rotated = make_video("a.mp4", size=SIZE), tmp_path / "rotated.mp4"
    subprocess.run(
        [tools.ffmpeg, "-v", "error", "-display_rotation", "90", "-i", original, "-c", "copy", rotated],
        check=True,
    )
    (result,) = render(make_job(rotated)).files
    info = probe_video(result, tools)
    assert (info.width, info.height, info.rotation) == (180, 320, 0)


def test_aspect_ratio(make_video, make_job, tools):
    original = make_video("a.mp4", "-vf", "setsar=4/3", size=SIZE)
    (stream,) = streams(render(make_job(original)).files[0], tools, "video")
    assert stream["sample_aspect_ratio"] == "4:3"


def test_odd_size(make_video, make_job, folder):
    original = make_video("a.mkv", "-vf", "format=yuv444p,crop=63:36", "-pix_fmt", "yuv444p")
    with pytest.raises(RendererError, match="63x36"):
        render(make_job(original))
    assert list(folder.iterdir()) == []


def test_playable_while_it_downloads(make_video, make_job):
    content = render(make_job(make_video("a.mp4", size=SIZE))).files[0].read_bytes()
    assert content.index(b"moov") < content.index(b"mdat")


# --- Audio ---


@pytest.mark.parametrize("codec, extension", [
    ("aac", "mp4"), ("aac", "mts"), ("ac3", "mts"), ("libmp3lame", "mkv"), ("libopus", "mkv"),
    ("alac", "mov"), ("flac", "mkv"),
])  # fmt: skip
def test_compatible_audio_is_copied(make_video, make_job, tools, codec, extension):
    original = make_video(f"a.{extension}", "-c:a", codec, size=SIZE, inputs=tone())
    result = render(make_job(original))
    (old,), (new,) = streams(original, tools, "audio"), streams(result.files[0], tools, "audio")
    assert new["codec_name"] == old["codec_name"]
    if (codec, extension) != ("aac", "mts"):  # There each packet has a header that MP4 does not use.
        assert audio_packets(result.files[0], tools) == audio_packets(original, tools)
    assert result.notices == ()


@pytest.mark.parametrize("codec, extension", [("pcm_s16le", "mov"), ("libvorbis", "mkv")])
def test_incompatible_audio_is_converted(make_video, make_job, tools, codec, extension):
    original = make_video(f"a.{extension}", "-c:a", codec, size=SIZE, inputs=tone())
    result = render(make_job(original))
    (audio,) = streams(result.files[0], tools, "audio")
    assert audio["codec_name"] == "aac"
    assert float(audio["duration"]) == pytest.approx(2, abs=0.05)
    (notice,) = result.notices
    assert "no se admite en MP4" in notice and "AAC" in notice


def test_several_audio_streams(make_video, make_job, tools):
    maps = ("-map", "0", "-map", "1", "-map", "2", "-c:a:0", "pcm_s16le", "-c:a:1", "ac3")
    original = make_video("a.mkv", *maps, size=SIZE, inputs=(*tone(), *tone()))
    (result,) = render(make_job(original)).files
    assert [stream["codec_name"] for stream in streams(result, tools, "audio")] == ["aac", "ac3"]


def test_without_audio(make_video, make_job, tools):
    result = render(make_job(make_video("a.mp4", size=SIZE)))
    assert streams(result.files[0], tools, "audio") == []
    assert result.notices == ()


@pytest.mark.parametrize("unknown", ["", "none", "unknown"])
def test_unknown_audio_is_left_out(make_video, make_job, tools, unknown):
    maps = ("-map", "0", "-map", "1", "-map", "1", "-c:a", "aac")
    original = make_video("a.mp4", *maps, size=SIZE, inputs=tone())
    video = replace(probe_video(original, tools), audio_codecs=("aac", unknown))
    result = render(make_job(original, video=video))
    assert len(streams(result.files[0], tools, "audio")) == 1
    assert "Se omite una pista" in result.notices[0]


def test_each_format_is_reported_once(make_video, tools):
    video = probe_video(make_video("a.mp4"), tools)
    (notice,) = audio_notices(replace(video, audio_codecs=("pcm_s16le", "pcm_s16le", "aac")))
    assert "pcm_s16le" in notice


@pytest.mark.parametrize("seconds", [1, 20])
def test_audio_of_another_length(make_video, make_job, tools, seconds):
    original = make_video("a.mkv", "-c:a", "aac", seconds=4, size=SIZE, inputs=tone(seconds))
    (result,) = render(make_job(original)).files
    assert streams(result, tools, "video")[0]["nb_read_frames"] == "100"
    assert float(streams(result, tools, "audio")[0]["duration"]) == pytest.approx(seconds, abs=0.05)


@pytest.mark.parametrize("codec, extension", [
    ("aac", "mp4"), ("pcm_s16le", "mov"), ("aac", "mts"), ("pcm_s16le", "mkv"),
])  # fmt: skip
@pytest.mark.parametrize("offset", ["0", "0.7", "-0.7"])
def test_audio_stays_synchronized(tools, make_job, tmp_path, codec, extension, offset):
    """A beep and a flash every second, displaced or not: each one stays at its instant."""
    original = tmp_path / f"a.{extension}"
    subprocess.run(
        [tools.ffmpeg, "-v", "error", "-f", "lavfi", "-i",
         "color=black:size=320x180:rate=50:duration=6,geq=lum='if(lt(mod(T,1),0.1),235,16)':cb=128:cr=128",
         "-itsoffset", offset, "-f", "lavfi", "-i",
         "aevalsrc='if(lt(mod(t,1),0.1),sin(2*PI*1000*t),0)':s=48000:d=6",
         "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", codec, "-b:a", "192k", original],
        check=True,
    )  # fmt: skip
    (result,) = render(make_job(original, package=make_project([0]))).files
    old, new = beeps(original, tools), beeps(result, tools)
    assert len(new) == len(old) >= 5
    assert new == pytest.approx(old, abs=0.005)
    assert flashes(result, tools) == pytest.approx(flashes(original, tools), abs=0.001)


def beeps(path, tools):
    """Seconds from the start of the file at which each beep starts."""
    rate = 8000
    raw = subprocess.run(
        [tools.ffmpeg, "-v", "error", "-i", path, "-map", "0:a", "-af",
         f"aresample={rate}:async=1:first_pts=0", "-f", "s16le", "-ac", "1", "-",
         # Not used, but otherwise the start of the file could be that of the audio.
         "-map", "0:v", "-c", "copy", "-f", "null", "-"],
        check=True, capture_output=True,
    ).stdout  # fmt: skip
    found, silence = [], rate
    for index, sample in enumerate(array("h", raw)):
        if abs(sample) > 1000:
            if silence > rate // 4:
                found.append(index / rate)
            silence = 0
        else:
            silence += 1
    return found


def flashes(path, tools):
    filters = "crop=32:32:280:140,scale=1:1,format=gray"
    pixels = subprocess.run(
        [tools.ffmpeg, "-v", "error", "-i", path, "-map", "0:v", "-vf", filters, "-fps_mode", "passthrough",
         "-f", "rawvideo", "-"],
        check=True, capture_output=True,
    ).stdout  # fmt: skip
    times = instants(path, tools)
    return [float(times[n]) for n in range(1, len(pixels)) if pixels[n] > 128 > pixels[n - 1]]


# --- Quality ---


def test_qualities(make_video, make_job):
    assert RenderJob.quality is BALANCED
    assert [quality.label for quality in QUALITIES] == ["Rápida", "Equilibrada", "Alta"]
    assert all(quality.description for quality in QUALITIES)
    original = make_video("a.mp4", size=SIZE)
    for quality in QUALITIES:
        (result,) = render(make_job(original, quality=quality, name=quality.label)).files
        # x264 writes its settings.
        assert f"crf={quality.crf}.0".encode() in result.read_bytes()


# --- Existing files ---


@pytest.mark.parametrize("overwrite", [False, True])
@pytest.mark.parametrize("name", ["a", "A"])
def test_never_over_the_original(make_video, make_job, tmp_path, overwrite, name):
    original = make_video("a.mp4", size=SIZE)
    before = digest(original)
    job = make_job(original, folder=tmp_path, name=name, overwrite=overwrite)
    with pytest.raises(RendererError, match="no puede reemplazar al vídeo original"):
        render(job)
    assert digest(original) == before


@pytest.mark.parametrize("cancelled", [False, True])
def test_original_called_like_the_partial_file(make_video, make_job, tmp_path, cancelled):
    original = make_video("b.partial.mp4", size=SIZE)
    before = digest(original)
    job = make_job(original, folder=tmp_path, name="b")
    cancel = Event()

    def cancel_at_once(progress):
        if progress.phase == MAKING_MP4:
            cancel.set()

    if cancelled:
        with pytest.raises(JobCancelled):
            render(job, cancel_at_once, cancel)
    else:
        assert render(job).files == (tmp_path / "b.mp4",)
    assert digest(original) == before


def test_existing_file(make_video, make_job, folder):
    job = make_job(make_video("a.mp4", size=SIZE))
    job.outputs[0].write_bytes(b"x")
    assert render_job.existing_outputs(job) == [job.outputs[0]]
    with pytest.raises(RendererError, match="Ya existe"):
        render(job)
    assert job.outputs[0].read_bytes() == b"x"
    render(replace(job, overwrite=True))
    assert job.outputs[0].stat().st_size > 1000
    assert list(folder.iterdir()) == [job.outputs[0]]


def test_file_created_meanwhile(make_video, make_job, folder):
    job = make_job(make_video("a.mp4", size=SIZE))
    (result,) = render(job, lambda progress: job.outputs[0].write_bytes(b"x")).files
    assert result == folder / f"{job.name} (2).mp4"
    assert job.outputs[0].read_bytes() == b"x"
    assert len(list(folder.iterdir())) == 2


def test_existing_file_in_use(make_video, make_job, monkeypatch):
    monkeypatch.setattr(render_job, "_RETRY_SECONDS", 0)
    job = make_job(make_video("a.mp4", size=SIZE), overwrite=True)
    job.outputs[0].write_bytes(b"x")
    # On Windows a file that is open cannot be replaced.
    with job.outputs[0].open("rb"):
        (result,) = render(job).files
    assert result.name == f"{job.name} (2).mp4"
    assert job.outputs[0].read_bytes() == b"x"


def test_missing_folder(make_video, make_job, tmp_path):
    with pytest.raises(RendererError, match="carpeta de destino"):
        render(make_job(make_video("a.mp4"), folder=tmp_path / "missing"))


def test_nothing_chosen(make_video, make_job):
    with pytest.raises(RendererError, match="qué generar"):
        render(make_job(make_video("a.mp4"), mp4=False))


# --- Progress and cancellation ---


def test_both_files_and_progress(long_video, make_job, folder, temporary):
    seen = []
    result = render(make_job(long_video, mov=True, quality=FAST), seen.append)
    assert [path.suffix for path in result.files] == [".mov", ".mp4"]
    assert sorted(folder.iterdir()) == sorted(result.files)
    assert list(temporary.iterdir()) == []
    for phase in (MAKING_MOV, MAKING_MP4):
        steps = [progress for progress in seen if progress.phase == phase]
        fractions = [progress.fraction for progress in steps]
        assert fractions == sorted(fractions)
        assert fractions[0] == 0 and fractions[-1] > 0.95
        assert any(0 < step.fraction < 1 and step.remaining_seconds > 0 for step in steps)


@pytest.mark.parametrize("phase", [MAKING_MOV, MAKING_MP4])
def test_cancel(long_video, make_job, folder, temporary, phase, monkeypatch):
    processes = []

    class Recorded(subprocess.Popen):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, **kwargs)
            processes.append(self)

    job = make_job(long_video, mov=True, quality=HIGH)
    monkeypatch.setattr(subprocess, "Popen", Recorded)
    other = folder / "other.partial.mp4"
    other.write_bytes(b"x")
    before = digest(long_video)
    cancel, seen = Event(), []

    def on_progress(progress):
        seen.append(progress)
        if progress.phase == phase and progress.fraction:
            cancel.set()

    with pytest.raises(JobCancelled):
        render(job, on_progress, cancel)
    assert seen[-1].phase == phase and seen[-1].fraction < 1
    assert processes and all(process.returncode is not None for process in processes)
    assert list(folder.iterdir()) == [other] and other.read_bytes() == b"x"
    assert list(temporary.iterdir()) == []
    assert digest(long_video) == before


def test_cancel_keeps_the_file_that_was_to_be_replaced(make_video, make_job, folder):
    job = make_job(make_video("a.mp4", size=SIZE), overwrite=True)
    job.outputs[0].write_bytes(b"x")
    cancel = Event()
    with pytest.raises(JobCancelled):
        # At the last moment.
        render(job, lambda progress: progress.phase == render_job.CHECKING and cancel.set(), cancel)
    assert job.outputs[0].read_bytes() == b"x"
    assert len(list(folder.iterdir())) == 1


def test_failed_progress_does_not_block_ffmpeg(make_video, make_job):
    def on_progress(progress):
        if progress.fraction:
            raise ValueError

    assert render(make_job(make_video("a.mp4", size=SIZE)), on_progress).files


# --- Disk space ---


def test_not_enough_space(make_video, make_job, monkeypatch):
    job = make_job(make_video("a.mp4", size=SIZE), mov=True)
    assert space_warning(job) is None
    monkeypatch.setattr(shutil, "disk_usage", lambda path: SimpleNamespace(free=100 * 1024))
    warning = space_warning(replace(job, video=replace(job.video, duration_ms=7_200_000)))
    assert "Puede faltar espacio" in warning
    assert re.search(r"ocupar \d+,\d MB y quedan 0,1 MB libres", warning)


@pytest.mark.parametrize("quality", QUALITIES)
def test_estimated_size(make_video, make_job, quality):
    # Noisy, as if recorded by a camera.
    options = ("-vf", "noise=alls=4:allf=t", "-preset", "veryfast", "-crf", "20")
    job = make_job(make_video("a.mp4", *options, seconds=4, size="1280x720"), quality=quality, mov=True)
    mov, mp4 = render(job).files
    assert 0.3 < mp4.stat().st_size / estimate_mp4_bytes(job.video, quality) < 1.5
    # Of 25 frames per second, four seconds.
    estimated = 100 * 1280 * 720 * render_job._MOV_BYTES_PER_PIXEL
    assert 0.3 < mov.stat().st_size / estimated < 1.5


# --- Failures and check of the result ---


def test_ffmpeg_fails(make_video, make_job, folder, temporary, monkeypatch, caplog):
    job = make_job(make_video("a.mp4", size=SIZE))
    monkeypatch.setattr(render_job, "mp4_args", lambda *args: ["-i", "missing.mp4", "out.mp4"])
    with pytest.raises(RendererError, match="FFmpeg ha fallado"):
        render(job)
    assert "missing.mp4" in caplog.text
    assert list(folder.iterdir()) == list(temporary.iterdir()) == []


def test_original_damaged_halfway(make_video, make_job, folder):
    original = make_video("a.mp4", "-movflags", "+faststart", seconds=10, size=SIZE)
    half = original.stat().st_size // 2
    original.write_bytes(original.read_bytes()[:half])
    with pytest.raises(RendererError, match="no dura lo mismo"):
        render(make_job(original))
    assert list(folder.iterdir()) == []


@pytest.fixture
def results(make_video, make_job, tools):
    """A good MOV and a good MP4, and a function that checks them."""
    original = make_video("a.mp4", "-c:a", "aac", seconds=6, size=SIZE, inputs=tone(6))
    job = make_job(original, mov=True)
    files = {path.suffix: path for path in render(job).files}
    expected = {
        ".mov": {"codec": "prores", "audio_streams": 0},
        ".mp4": {"codec": "h264", "audio_streams": 1},
    }

    def check(path, video=job.video, **changes):
        values = {"end_ms": original_end_ms(job.video, tools)} | expected[path.suffix] | changes
        check_result(path, video, tools, **values)

    return SimpleNamespace(mov=files[".mov"], mp4=files[".mp4"], video=job.video, check=check)


def test_good_result(results):
    results.check(results.mov)
    results.check(results.mp4)


@pytest.mark.parametrize("kind", ["mov", "mp4"])
def test_truncated_result(results, kind):
    path = getattr(results, kind)
    content = path.read_bytes()
    for length in (0, 5, 100, len(content) // 2, len(content) * 9 // 10, len(content) - 1):
        path.write_bytes(content[:length])
        with pytest.raises(RendererError, match="está incompleto"):
            results.check(path)


def test_truncated_result_is_not_published(make_video, make_job, folder, monkeypatch):
    run = render_job.run_ffmpeg

    def truncated(tools, args, **kwargs):
        run(tools, args, **kwargs)
        path = Path(args[-1])
        path.write_bytes(path.read_bytes()[:-100])

    monkeypatch.setattr(render_job, "run_ffmpeg", truncated)
    with pytest.raises(RendererError, match="está incompleto"):
        render(make_job(make_video("a.mp4", size=SIZE)))
    assert list(folder.iterdir()) == []


def test_missing_result(results):
    results.mp4.unlink()
    with pytest.raises(RendererError, match="está incompleto"):
        results.check(results.mp4)


def test_damaged_result(results):
    content = results.mp4.read_bytes()
    start = content.index(b"mdat") + 4
    results.mp4.write_bytes(content[:start] + bytes(len(content) - start))
    with pytest.raises(RendererError, match="se ha descartado"):
        results.check(results.mp4)


def test_result_unlike_the_original(results):
    with pytest.raises(RendererError, match="mide 320x180 en lugar de 640x360"):
        results.check(results.mp4, video=replace(results.video, width=640, height=360))
    for end_ms in (4000, 8000):
        with pytest.raises(RendererError, match="no dura lo mismo"):
            results.check(results.mp4, end_ms=end_ms)
    with pytest.raises(RendererError, match="falta el audio"):
        results.check(results.mp4, audio_streams=2)
    with pytest.raises(RendererError, match="no contiene el vídeo"):
        results.check(results.mp4, codec="prores")
