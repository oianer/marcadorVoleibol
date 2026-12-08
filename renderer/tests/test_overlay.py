import json
import random
import subprocess
from fractions import Fraction

import pytest
from PIL import Image

from conftest import FIXTURES
from overlay_samples import HEIGHT, HIDDEN, WIDTH, make_project, read_state, svg
from volleyscore_renderer.errors import RendererError
from volleyscore_renderer.overlay import KEEP_TIMESTAMPS, composition_filter, prepare_overlay
from volleyscore_renderer.project_package import OverlayState, read_package
from volleyscore_renderer.render_job import RenderJob, render
from volleyscore_renderer.video_info import probe_video

# Short side, so that a project scaled by 1080 / SIDE is drawn at 1:1.
SIDE = 64
SCALE = 1080 / SIDE
SECONDS = 12
GRAY = ("-vf", "format=gray,lutyuv=y=128,format=yuv420p", "-qp", "0")
# From 30 to irregular, with gaps of one to four frames.
VFR = ("-vf", "select='not(mod(n,3))+not(mod(n,7))+lt(mod(n,50),20)',lutyuv=y=128:u=128:v=128",
       "-fps_mode", "vfr", "-qp", "0")  # fmt: skip


@pytest.fixture
def run(tools):
    def run(*args, cwd=None):
        command = [tools.ffmpeg, "-v", "error", "-y", *map(str, args)]
        result = subprocess.run(command, capture_output=True, cwd=cwd, timeout=120)
        assert result.returncode == 0, result.stderr.decode()
        return result.stdout

    return run


@pytest.fixture
def folder(tmp_path):
    folder = tmp_path / "overlay"
    folder.mkdir()
    return folder


@pytest.fixture
def compose(tools, run, tmp_path):
    def compose(package, path, folder, *options):
        video = probe_video(path, tools)
        overlay = prepare_overlay(package, video, folder)
        output = tmp_path / "composed.mp4"
        run("-i", video.path, *overlay.input_args, "-filter_complex", composition_filter(video, overlay),
            "-map", "[out]", *KEEP_TIMESTAMPS, "-c:v", "libx264", "-qp", "0", *options, output,
            cwd=folder)  # fmt: skip
        return output

    return compose


def instants(path, tools):
    """Of each frame, in seconds from the start of the file."""
    result = subprocess.run(
        [tools.ffprobe, "-v", "error", "-select_streams", "v:0", "-of", "json", "-show_entries",
         "frame=best_effort_timestamp:stream=time_base:format=start_time", path],
        check=True, capture_output=True, text=True,
    )  # fmt: skip
    data = json.loads(result.stdout)
    base = Fraction(data["streams"][0]["time_base"])
    start = Fraction(data["format"]["start_time"])
    return [frame["best_effort_timestamp"] * base - start for frame in data["frames"]]


def states_seen(path, run, width):
    pixels = run("-i", path, "-vf", f"crop={width}:{HEIGHT}:0:0,scale=out_range=pc,format=gray",
                 "-fps_mode", "passthrough", "-f", "rawvideo", "-")  # fmt: skip
    size = width * HEIGHT
    return [read_state(pixels[at : at + size], width) for at in range(0, len(pixels), size)]


def state_at(package, instant):
    if package.end_ms is not None and instant * 1000 >= package.end_ms:
        return HIDDEN
    seen = [number for number, state in enumerate(package.states) if state.from_ms <= instant * 1000]
    return seen[-1] if seen else HIDDEN


def many_times(source):
    """Random ones, and others next to or exactly at the instant of a frame."""
    chance = random.Random(17)
    times = {chance.randrange(500, 11_000) for _ in range(40)}
    for instant in chance.sample([instant for instant in source if 0.5 < instant < 11], 15):
        nearest = round(instant * 1000)
        times |= {nearest - 1, nearest, nearest + 1}
    return sorted(times)


def project_for(source, **changes):
    return make_project(many_times(source), scale=SCALE, end_ms=11_500, **changes)


SIZE = f"{WIDTH}x{SIDE}"


def check_synchronized(original, composed, package, tools, run):
    before, after = instants(original, tools), instants(composed, tools)
    assert len(after) == len(before)
    assert max(abs(a - b) for a, b in zip(after, before, strict=True)) <= Fraction(1, 90000)
    seen = states_seen(composed, run, WIDTH)
    assert seen == [state_at(package, instant) for instant in before]
    assert seen[0] is HIDDEN and seen[-1] is HIDDEN
    assert len(set(seen)) > 40


# --- Composition over the video ---


@pytest.mark.parametrize("extension", ["mp4", "mov", "mkv", "mts", "avi"])
@pytest.mark.parametrize("rate", ["25", "30000/1001", "30", "50", "60000/1001", "60"])
def test_every_frame_at_constant_rate(make_video, compose, folder, tools, run, rate, extension):
    # AVI does not store the instants of reordered frames; its time base is one frame.
    options = ("-bf", "0") if extension == "avi" else ()
    original = make_video(f"a.{extension}", *GRAY, *options, rate=rate, seconds=SECONDS, size=SIZE)
    package = project_for(instants(original, tools))
    composed = compose(package, original, folder)
    check_synchronized(original, composed, package, tools, run)


@pytest.mark.parametrize("extension", ["mp4", "mkv"])
@pytest.mark.parametrize("rate", ["30", "60000/1001"])
def test_every_frame_at_variable_rate(make_video, compose, folder, tools, run, rate, extension):
    original = make_video(f"a.{extension}", *VFR, rate=rate, seconds=SECONDS, size=SIZE)
    assert probe_video(original, tools).variable_frame_rate
    package = project_for(instants(original, tools))
    composed = compose(package, original, folder)
    check_synchronized(original, composed, package, tools, run)


def test_no_drift_in_a_long_video(make_video, compose, folder, tools, run):
    # Two hours at one frame every two seconds.
    original = make_video("a.mp4", *GRAY, rate="1/2", seconds=7200, size=SIZE)
    times = [instant * 1000 for instant in instants(original, tools)]
    changes = [int(time) + delta for time, delta in zip(times[40::30], [0, 1, -1] * 50, strict=False)][:100]
    package = make_project(changes, scale=SCALE)
    composed = compose(package, original, folder)
    assert states_seen(composed, run, WIDTH) == [state_at(package, t) for t in instants(original, tools)]


def test_changes_after_the_end_add_no_frames(make_video, compose, folder, tools, run):
    original = make_video("a.mp4", *GRAY, size=SIZE)
    package = make_project([0, 1000, 1990, 5000, 9_000_000], scale=SCALE)
    composed = compose(package, original, folder)
    assert states_seen(composed, run, WIDTH) == [0] * 25 + [1] * 25


def test_from_start_to_end(make_video, compose, folder, run):
    composed = compose(make_project([0], scale=SCALE), make_video("a.mp4", *GRAY, size=SIZE), folder)
    assert states_seen(composed, run, WIDTH) == [0] * 50


def test_folder_with_special_characters(make_video, compose, tmp_path, run):
    folder = tmp_path / "Peñón d'Or %03d [a],b;c"
    folder.mkdir()
    composed = compose(make_project([1000], scale=SCALE), make_video("a.mp4", *GRAY, size=SIZE), folder)
    assert states_seen(composed, run, WIDTH) == [HIDDEN] * 25 + [0] * 25


def test_images_depend_on_the_states_and_not_on_the_duration(make_video, tools, folder):
    video = probe_video(make_video("a.mp4"), tools)
    package = make_project(range(0, 7_200_000, 60_000))
    frames = {state.frame: package.frames[state.frame] for state in package.states[:100]}
    states = tuple(
        OverlayState(state.from_ms, list(frames)[number % 100])
        for number, state in enumerate(package.states)
    )
    prepare_overlay(make_project(states=states, frames=frames), video, folder)
    assert len(list(folder.glob("*.png"))) == 101


def test_folder_that_cannot_be_written(make_video, tools, tmp_path):
    video = probe_video(make_video("a.mp4"), tools)
    with pytest.raises(RendererError, match="guardar las imágenes"):
        prepare_overlay(make_project(), video, tmp_path / "missing")


# --- Position and color in the video ---

RED = (0xE0, 0x20, 0x40)
BLUE = (0x30, 0x60, 0xA0)


def red_project(**changes):
    content = '<rect x="0" y="0" width="80" height="40" fill="#e02040"/>'
    frames = {"overlay/frames/0001.svg": svg(content, 80, 40)}
    return make_project(width=80, height=40, frames=frames, **changes)


def plain_video(run, path, *options, size, matrix, tags=""):
    run("-f", "lavfi", "-i", f"color=0x3060a0:size={size}:duration=0.2,format=gbrp", "-vf",
        f"scale=out_color_matrix={matrix}:out_range=tv,format=yuv420p{tags}", "-c:v", "libx264", "-qp", "0",
        *options, path)  # fmt: skip
    return path


def picture(run, path, tmp_path, matrix="bt709"):
    run("-i", path, "-frames:v", "1", "-vf", f"scale=in_color_matrix={matrix}:in_range=tv,format=rgb24",
        tmp_path / "picture.png")  # fmt: skip
    return Image.open(tmp_path / "picture.png").convert("RGB")


def red_box(image):
    red = image.convert("YCbCr").getchannel("Cr").point(lambda value: 255 if value > 160 else 0)
    return red.getbbox()


UNTAGGED = ",setparams=colorspace=unknown"


@pytest.mark.parametrize("size, matrix, tags", [
    ("1920x1080", "bt709", ",setparams=colorspace=bt709"),
    ("1920x1080", "bt709", UNTAGGED),
    ("720x576", "smpte170m", ",setparams=colorspace=smpte170m"),
    ("720x576", "smpte170m", UNTAGGED),
    ("1920x1080", "smpte170m", ",setparams=colorspace=smpte170m"),
])  # fmt: skip
def test_colors(run, tools, compose, folder, tmp_path, size, matrix, tags):
    original = plain_video(run, tmp_path / "a.mp4", size=size, matrix=matrix, tags=tags)
    assert probe_video(original, tools).color_matrix == (None if tags == UNTAGGED else matrix)
    image = picture(run, compose(red_project(), original, folder), tmp_path, matrix)
    assert image.getpixel((20, 10)) == pytest.approx(RED, abs=4)
    assert image.getpixel((600, 500)) == pytest.approx(BLUE, abs=4)


@pytest.mark.parametrize("pixels", [(40, 30), (41, 30), (40, 31), (41, 31)])
def test_position_in_odd_pixels(run, compose, folder, tmp_path, pixels):
    original = plain_video(run, tmp_path / "a.mp4", size="1920x1080", matrix="bt709")
    x, y = pixels
    composed = compose(red_project(offset_x=x / 19.2, offset_y=y / 10.8), original, folder)
    plane = run("-i", composed, "-frames:v", "1", "-vf", "extractplanes=y", "-f", "rawvideo", "-")
    luma = Image.frombytes("L", (1920, 1080), plane)
    background = luma.getpixel((1000, 900))
    box = luma.point(lambda value: 255 if abs(value - background) > 5 else 0).getbbox()
    assert box == (x, y, x + 80, y + 40)


@pytest.mark.parametrize("size, rotation, seen", [
    ("1080x1920", 0, (1080, 1920)),
    ("1920x1080", 90, (1080, 1920)),
    ("1920x1080", 180, (1920, 1080)),
    ("1280x720", 0, (1280, 720)),
    ("3840x2160", 0, (3840, 2160)),
])  # fmt: skip
def test_resolution_and_orientation(run, compose, folder, tmp_path, size, rotation, seen):
    original = plain_video(run, tmp_path / "a.mp4", size=size, matrix="bt709")
    if rotation:
        rotated = tmp_path / "rotated.mp4"
        run("-display_rotation", rotation, "-i", original, "-c", "copy", rotated)
        original = rotated
    package = red_project(anchor="bottom-right", offset_x=5, offset_y=10, scale=2)
    image = picture(run, compose(package, original, folder), tmp_path)

    unit = min(seen) / 1080
    right, bottom = seen[0] * 0.95, seen[1] * 0.9
    expected = (right - 160 * unit, bottom - 80 * unit, right, bottom)
    assert image.size == seen
    assert red_box(image) == pytest.approx(expected, abs=2)


def test_package_exported_by_the_web(run, compose, folder, tmp_path, tools):
    original = tmp_path / "a.mp4"
    run("-f", "lavfi", "-i", "color=0x3060a0:size=640x360:rate=5:duration=60", "-c:v", "libx264", original)
    package = read_package(FIXTURES / "match.zip")
    composed = compose(package, original, folder, "-preset", "ultrafast")
    pixels = run("-i", composed, "-vf", "format=gray", "-f", "rawvideo", "-")
    frames = [pixels[at : at + 640 * 360] for at in range(0, len(pixels), 640 * 360)]
    assert len(frames) == 300
    blank = frames[0]
    assert all(frame == blank for frame in frames[:10] + frames[275:])
    changes = [number * 200 for number in range(1, 300) if frames[number] != frames[number - 1]]
    expected = [state.from_ms for state in package.states] + [package.end_ms]
    assert changes == [-(-time // 200) * 200 for time in expected]


# --- Transparent MOV ---


@pytest.fixture
def make_mov(tools, tmp_path):
    def make(package, path):
        video = probe_video(path, tools)
        job = RenderJob(package, video, tools, tmp_path, "Overlay ñ %03d", mp4=False, mov=True)
        return render(job).files[0]

    return make


def test_mov_format(make_video, make_mov, tools):
    original = make_video("a.mp4", rate="30000/1001", seconds=3, size="320x180")
    data = json.loads(subprocess.run(
        [tools.ffprobe, "-v", "error", "-of", "json", "-count_frames", "-show_streams",
         make_mov(make_project(), original)],
        check=True, capture_output=True, text=True,
    ).stdout)  # fmt: skip
    (stream,) = data["streams"]
    assert (stream["codec_name"], stream["profile"], stream["codec_tag_string"]) == ("prores", "4444", "ap4h")
    assert stream["pix_fmt"].startswith("yuva444p")
    assert (stream["width"], stream["height"]) == (320, 180)
    assert stream["avg_frame_rate"] == stream["r_frame_rate"] == "30000/1001"
    assert stream["nb_read_frames"] == "90"
    assert stream["color_space"] == "bt709"


@pytest.mark.parametrize("rate", ["25", "30000/1001", "30", "50", "60"])
def test_mov_every_frame(make_video, make_mov, tools, run, tmp_path, rate):
    original = make_video("a.mkv", *GRAY, rate=rate, seconds=SECONDS, size=SIZE)
    frames = len(instants(original, tools))
    # Of the exact instants: those of the original are rounded to milliseconds.
    exact = [number / Fraction(rate) for number in range(frames)]
    package = project_for(exact)
    mov = make_mov(package, original)
    assert len(instants(mov, tools)) == frames
    over_gray = tmp_path / "over.mkv"
    run("-f", "lavfi", "-i", f"color=0x808080:size={SIZE}:rate={rate}:duration={SECONDS + 1}", "-i", mov,
        "-filter_complex", "[0][1]overlay=shortest=1", "-c:v", "libx264", "-qp", "0", over_gray)  # fmt: skip
    seen = states_seen(over_gray, run, WIDTH)[:frames]
    assert seen == [state_at(package, instant) for instant in exact]


def test_mov_of_a_variable_rate_video(make_video, make_mov, tools):
    original = make_video("a.mp4", *VFR, rate="30", seconds=SECONDS, size=SIZE)
    times = instants(make_mov(make_project([0, 500]), original), tools)
    gaps = {round(float(b - a), 3) for a, b in zip(times, times[1:], strict=False)}
    assert max(gaps) - min(gaps) < 0.002
    assert float(times[-1]) == pytest.approx(SECONDS, abs=0.2)


HALF = '<g opacity="0.5"><rect x="0" y="0" width="80" height="40" fill="#e02040"/></g>'
SOLID = '<rect x="80" y="0" width="80" height="40" fill="#e02040"/>'


def test_mov_transparency(make_mov, run, tmp_path):
    original = plain_video(run, tmp_path / "a.mp4", size="1920x1080", matrix="bt709")
    # Half the scoreboard is translucent and the rest, solid.
    frames = {"overlay/frames/0001.svg": svg(HALF + SOLID, 160, 40)}
    package = make_project(width=160, height=40, frames=frames, offset_x=41 / 19.2, offset_y=31 / 10.8)
    mov = make_mov(package, original)

    filters = "format=yuva444p16le,extractplanes=a,format=gray16le"
    alpha_plane = run("-i", mov, "-frames:v", "1", "-vf", filters, "-f", "rawvideo", "-")
    alpha = memoryview(alpha_plane).cast("H")
    for y in range(1080):
        row = alpha[y * 1920 : (y + 1) * 1920]
        if y not in range(31, 71):
            assert not any(row)
            continue
        assert not any(row[:41]) and not any(row[201:])
        assert all(value / 65535 == pytest.approx(0.5, abs=0.01) for value in row[41:121])
        assert all(value / 65535 > 0.998 for value in row[121:201])


@pytest.mark.parametrize("background", [(0x30, 0xA0, 0x60), (255, 255, 255), (0, 0, 0)])
def test_mov_over_another_video(make_mov, run, tmp_path, background):
    original = plain_video(run, tmp_path / "a.mp4", size="1920x1080", matrix="bt709")
    frames = {"overlay/frames/0001.svg": svg(HALF + SOLID, 160, 40)}
    package = make_project(width=160, height=40, frames=frames, offset_x=40 / 19.2, offset_y=30 / 10.8)
    mov = make_mov(package, original)
    color = "0x{:02x}{:02x}{:02x}".format(*background)
    run("-f", "lavfi", "-i", f"color={color}:size=1920x1080,format=gbrp", "-i", mov, "-filter_complex",
        "[0][1]overlay=format=gbrp", "-frames:v", "1", tmp_path / "over.png")  # fmt: skip
    image = Image.open(tmp_path / "over.png").convert("RGB")
    mixed = tuple((a + b) / 2 for a, b in zip(RED, background, strict=True))
    assert image.getpixel((80, 50)) == pytest.approx(mixed, abs=5)
    assert image.getpixel((160, 50)) == pytest.approx(RED, abs=4)
    for outside in ((30, 50), (80, 20), (210, 50), (80, 80), (1900, 1000)):
        assert image.getpixel(outside) == pytest.approx(background, abs=2)


def test_mov_does_not_overwrite(make_video, make_mov, tmp_path):
    existing = tmp_path / "Overlay ñ %03d.mov"
    existing.write_bytes(b"x")
    with pytest.raises(RendererError, match="Ya existe"):
        make_mov(make_project(), make_video("a.mp4"))
    assert existing.read_bytes() == b"x"
