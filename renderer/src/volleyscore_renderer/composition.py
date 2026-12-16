"""The final MP4: the intro, the video with the scoreboard, the closing screen, and its audio (D3, D12, F2).

With a size limit, also how much it can weigh and how much that will show (D1-D5 of
`limite-de-tamano-del-video`).
"""

import math
from dataclasses import dataclass, replace
from pathlib import Path

from .errors import RendererError
from .intro import ClosingImage, IntroImages, audio_filter, silence_until
from .overlay import KEEP_TIMESTAMPS, Overlay, composition_filter
from .video_info import LOCAL_ONLY, VideoInfo

_COPIED_AUDIO = {"aac", "ac3", "alac", "eac3", "flac", "mp3", "opus"}
# FFmpeg cannot even decode it, such as the spatial audio that some phones add to the normal one.
_UNKNOWN_AUDIO = {"", "none", "unknown"}
_AUDIO_KBPS = 256


@dataclass(frozen=True)
class Quality:
    # The interface knows it by this name.
    name: str
    preset: str
    crf: int
    # Of an ordinary video, to estimate the size.
    bits_per_pixel: float


FAST = Quality("fast", "veryfast", 21, 0.18)
BALANCED = Quality("balanced", "faster", 20, 0.2)
HIGH = Quality("high", "medium", 18, 0.28)
QUALITIES = (FAST, BALANCED, HIGH)

# --- Size limit ---

# For the MP4 container and the small deviations of the encoder (D1).
_MARGIN = 0.95
# Below it there is hardly a picture.
_MIN_VIDEO_BPS = 100_000
# Bits per pixel and frame from which each level starts (D4), calibrated with recordings of a camera in 4K and
# of a phone: 0.08 to 0.095 in Full HD looks good.
GOOD, SOME, POOR = "good", "some", "poor"
_LEVELS = ((GOOD, 0.08), (SOME, 0.04))
# Short sides that can be proposed, from the largest (D5).
SHORT_SIDES = (2160, 1440, 1080, 720)
# What x264 writes in the analysis, measured and rounded up: some statistics per frame and a few bytes per
# block of 16x16 pixels. Some GB for a set in 4K.
_ANALYSIS_BYTES_PER_FRAME = 400
_ANALYSIS_BYTES_PER_BLOCK = 4
# Of the average rate, in two passes.
_SLOW_CEILING = 1.5
# Of the analysis, in the folder of the overlay, where FFmpeg runs.
_ANALYSIS_FILE = "analysis"


@dataclass(frozen=True)
class SizeLimit:
    max_bytes: int
    # Two passes, "Lento"; otherwise one, "Rápido".
    slow: bool = False


@dataclass(frozen=True)
class Encoding:
    """How the picture is compressed. Rates in bits per second."""

    preset: str
    crf: int | None = None
    # One pass: constant quality with a ceiling (D2).
    max_rate: int | None = None
    # Two passes: average rate (D3).
    rate: int | None = None

    @property
    def passes(self) -> int:
        return 2 if self.rate else 1

    def args(self, pass_number: int | None = None) -> list[str]:
        if self.rate:
            # Without a ceiling, x264 can double the rate with a picture that is very hard to compress.
            ceiling = round(self.rate * _SLOW_CEILING)
            return [
                "-preset", self.preset, "-b:v", str(self.rate), "-maxrate", str(ceiling),
                "-bufsize", str(2 * self.rate), "-pass", str(pass_number or 2),
                "-passlogfile", _ANALYSIS_FILE,
            ]  # fmt: skip
        args = ["-preset", self.preset, "-crf", str(self.crf)]
        if self.max_rate:
            args += ["-maxrate", str(self.max_rate), "-bufsize", str(2 * self.max_rate)]
        return args


def encoding_for(
    quality: Quality, limit: SizeLimit | None, video: VideoInfo, intro_ms: int = 0, closing_ms: int = 0
) -> Encoding:
    """`video` with the size of the result. Without a limit, that of the quality, as before."""
    if limit is None:
        return Encoding(quality.preset, quality.crf)
    available = max(_MIN_VIDEO_BPS, available_video_bps(video, limit.max_bytes, intro_ms, closing_ms))
    if limit.slow:
        # Not more than "Alta" would need: it would only make the file bigger (D3).
        return Encoding(BALANCED.preset, rate=min(available, _high_video_bps(video, intro_ms + closing_ms)))
    return Encoding(BALANCED.preset, HIGH.crf, max_rate=available)


def mp4_args(
    video: VideoInfo,
    overlay: Overlay,
    quality: Quality | Encoding,
    output: Path,
    intro: IntroImages | None = None,
    closing: ClosingImage | None = None,
    *,
    size: tuple[int, int] | None = None,
    pass_number: int | None = None,
) -> list[str]:
    """To be run in the overlay folder, where the images of the screens also are. All of them prepared for
    `size`, that of the result if it is not that of the video.

    The first of two passes only writes the analysis, in that folder. Without screens, size or limit, the same
    command as before they existed.
    """
    width, height = size or (video.width, video.height)
    if width % 2 or height % 2:
        raise RendererError(
            f"El vídeo mide {width}x{height} píxeles y el vídeo final solo admite medidas pares."
        )
    encoding = quality if isinstance(quality, Encoding) else Encoding(quality.preset, quality.crf)
    graph = composition_filter(video, overlay, intro, closing, size=size)
    analysis = encoding.passes == 2 and pass_number == 1
    total_ms = None
    if closing:
        total_ms = (intro.duration_ms if intro else 0) + video.duration_ms + closing.duration_ms
    audio = []
    for number, stream in enumerate(() if analysis else _audio_streams(video)):
        if intro:
            # Copying cannot add the silence (F2).
            label = f"[audio{number}]"
            graph += ";" + audio_filter(f"[0:a:{stream}]", intro, label, total_ms)
            audio += ["-map", label, f"-c:a:{number}", "aac", f"-b:a:{number}", f"{_AUDIO_KBPS}k"]
            continue
        audio += ["-map", f"0:a:{stream}"]
        if video.audio_codecs[stream] in _COPIED_AUDIO:
            # With a closing screen it just ends before the picture, which players take as silence (S4).
            audio += [f"-c:a:{number}", "copy"]
        else:
            audio += [
                f"-c:a:{number}", "aac", f"-b:a:{number}", f"{_AUDIO_KBPS}k",
                # Gaps become silence; otherwise what follows would be heard too early.
                f"-filter:a:{number}",
                "aresample=async=1" + ("" if total_ms is None else "," + silence_until(total_ms)),
            ]  # fmt: skip
    target = ["-an", "-f", "null", "-"] if analysis else [
        *audio, "-movflags", "+faststart", "-f", "mp4", str(output.absolute()),
    ]  # fmt: skip
    return [
        *LOCAL_ONLY, "-i", str(video.path), *overlay.input_args, *(intro.input_args if intro else ()),
        *overlay.layer_args, *overlay.sponsor_args, *(closing.input_args if closing else ()),
        "-filter_complex", graph, "-map", "[out]",
        "-c:v", "libx264", *encoding.args(pass_number), "-pix_fmt", "yuv420p", *KEEP_TIMESTAMPS, *target,
    ]  # fmt: skip


def audio_stream_count(video: VideoInfo) -> int:
    """In the MP4."""
    return len(_audio_streams(video))


def _audio_streams(video: VideoInfo) -> list[int]:
    return [index for index, codec in enumerate(video.audio_codecs) if codec not in _UNKNOWN_AUDIO]


def audio_notices(video: VideoInfo, intro_ms: int = 0) -> list[str]:
    """What the user should know about the audio of the MP4."""
    used = {video.audio_codecs[stream] for stream in _audio_streams(video)}
    if intro_ms and used:
        notices = [
            "El audio se ha convertido a AAC de alta calidad para añadir silencio durante la presentación."
        ]
    else:
        notices = [
            f"El audio está en un formato que no se admite en MP4 ({codec}): se convierte a AAC de alta "
            "calidad."
            for codec in sorted(used - _COPIED_AUDIO)
        ]
    if audio_stream_count(video) < len(video.audio_codecs):
        notices.append("Se omite una pista de audio del vídeo porque su formato es desconocido.")
    return notices


def estimate_mp4_bytes(video: VideoInfo, quality: Quality, intro_ms: int = 0, closing_ms: int = 0) -> int:
    audio_bps, _ = audio_bps_of(video, intro_ms)
    screens_ms = intro_ms + closing_ms
    return round(_picture_bytes(video, quality, screens_ms) + audio_bps / 8 * _seconds(video, screens_ms))


def _picture_bytes(video: VideoInfo, quality: Quality, screens_ms: int) -> float:
    bits = video.width * video.height * float(video.frame_rate) * video.duration_ms / 1000
    ordinary, original = bits * quality.bits_per_pixel / 8, original_bytes(video)
    # A simple picture takes up little in both, and a complex one a lot; but the original may be hardly
    # compressed.
    picture = min(ordinary, original * 3) if original < ordinary else min(original, ordinary * 4)
    # The screens are still: they are counted as the recording, which is more than they take.
    return picture * (1 + screens_ms / max(1, video.duration_ms))


def original_bytes(video: VideoInfo) -> int:
    return video.path.stat().st_size


def _seconds(video: VideoInfo, screens_ms: int) -> float:
    """Of the result, with its screens before and after the recording."""
    return (video.duration_ms + screens_ms) / 1000


def audio_bps_of(video: VideoInfo, intro_ms: int = 0) -> tuple[int, bool]:
    """Of all the audio of the MP4, and whether it is known: if the file does not say it for a copied
    stream, it is taken as converted (D1)."""
    total, known = 0, True
    for stream in _audio_streams(video):
        rate = video.audio_bitrates[stream] if stream < len(video.audio_bitrates) else None
        if intro_ms or video.audio_codecs[stream] not in _COPIED_AUDIO:
            total += _AUDIO_KBPS * 1000
        elif rate is None:
            total, known = total + _AUDIO_KBPS * 1000, False
        else:
            total += rate
    return total, known


def available_video_bps(video: VideoInfo, max_bytes: int, intro_ms: int = 0, closing_ms: int = 0) -> int:
    """What is left for the picture of the whole result, screens included. Zero or less if nothing."""
    audio_bps, _ = audio_bps_of(video, intro_ms)
    return math.floor(max_bytes * _MARGIN * 8 / _seconds(video, intro_ms + closing_ms)) - audio_bps


def _high_video_bps(video: VideoInfo, screens_ms: int) -> int:
    """What "Alta" is estimated to take, the same figure as `estimate_mp4_bytes`."""
    return math.ceil(_picture_bytes(video, HIGH, screens_ms) * 8 / _seconds(video, screens_ms))


def _bytes_for(video: VideoInfo, video_bps: float, intro_ms: int, closing_ms: int) -> int:
    """The maximum that leaves that rate for the picture."""
    audio_bps, _ = audio_bps_of(video, intro_ms)
    return math.ceil((video_bps + audio_bps) * _seconds(video, intro_ms + closing_ms) / 8 / _MARGIN)


def bits_per_pixel(video: VideoInfo, video_bps: float) -> float:
    return video_bps / (video.width * video.height * float(video.frame_rate))


def level_of(bits: float) -> str:
    return next((level for level, start in _LEVELS if bits >= start), POOR)


def resized(video: VideoInfo, short_side: int | None) -> VideoInfo:
    """With the size of the result: the short side given, the same aspect and even sizes (D5)."""
    if short_side is None:
        return video
    long_side = max(video.width, video.height) * short_side / min(video.width, video.height)
    long_side = 2 * max(1, round(long_side / 2))
    short_side = 2 * max(1, round(short_side / 2))
    if video.width >= video.height:
        return replace(video, width=long_side, height=short_side)
    return replace(video, width=short_side, height=long_side)


def smaller_short_sides(video: VideoInfo) -> tuple[int, ...]:
    """Those that can be proposed, from the largest; none for 1280x720 or less."""
    return tuple(side for side in SHORT_SIDES if side < min(video.width, video.height))


@dataclass(frozen=True)
class Option:
    """A size of the result, with a size limit."""

    width: int
    height: int
    # `None` for that of the video.
    short_side: int | None
    bits_per_pixel: float
    level: str
    estimated_bytes: int


@dataclass(frozen=True)
class LimitEstimate:
    """What will happen with a size limit, before generating anything (D1, D4, D5)."""

    current: Option
    # The least that can be asked for.
    minimum_bytes: int
    # There is room at least for the audio.
    fits: bool
    # The limit is more than "Alta" needs: the video will weigh less.
    unneeded: bool
    # The audio rate was not known.
    approximate: bool
    # A smaller size with which it would not show as much, if the current one is poor: the largest without
    # loss or, if none, the largest where it shows a little.
    proposal: Option | None
    # If it is poor and no smaller size helps: what it would take to show only a little.
    needed_bytes: int | None


def estimate_limit(
    video: VideoInfo,
    max_bytes: int,
    intro_ms: int = 0,
    short_side: int | None = None,
    closing_ms: int = 0,
) -> LimitEstimate:
    """`short_side`, if the user has accepted a smaller size; it is then the current one."""
    _, known = audio_bps_of(video, intro_ms)
    minimum = _bytes_for(video, _MIN_VIDEO_BPS, intro_ms, closing_ms)
    screens = (intro_ms, closing_ms)
    current = _option(video, max_bytes, screens, short_side)
    proposal = needed = None
    if current.level == POOR and short_side is None:
        options = [_option(video, max_bytes, screens, side) for side in smaller_short_sides(video)]
        # The largest without loss, or else the largest where it only shows a little.
        proposal = next(
            (option for level in (GOOD, SOME) for option in options if option.level == level), None
        )
        if proposal is None:
            pixels = video.width * video.height * float(video.frame_rate)
            needed = _bytes_for(video, _LEVELS[-1][1] * pixels, *screens)
    output = resized(video, short_side)
    return LimitEstimate(
        current=current,
        minimum_bytes=minimum,
        fits=max_bytes >= minimum,
        unneeded=available_video_bps(output, max_bytes, *screens) > _high_video_bps(output, sum(screens)),
        approximate=not known,
        proposal=proposal,
        needed_bytes=needed,
    )


def _option(video: VideoInfo, max_bytes: int, screens: tuple[int, int], short_side: int | None) -> Option:
    """`screens`: what those before and after the recording last."""
    output = resized(video, short_side)
    available = available_video_bps(output, max_bytes, *screens)
    high = _high_video_bps(output, sum(screens))
    bits = bits_per_pixel(output, max(0, available))
    # With room for what "Alta" needs, nothing is lost, even if it is little for a simple picture.
    level = GOOD if available >= high else level_of(bits)
    audio_bps, _ = audio_bps_of(video, screens[0])
    # Asking for more than "Alta" needs does not make it bigger.
    estimated = round((max(0, min(available, high)) + audio_bps) * _seconds(video, sum(screens)) / 8)
    return Option(output.width, output.height, short_side, bits, level, estimated)


def analysis_bytes(video: VideoInfo, screens_ms: int = 0) -> int:
    """What the files of the analysis of two passes take, with `video` at the size of the result."""
    blocks = math.ceil(video.width / 16) * math.ceil(video.height / 16)
    frames = math.ceil(float(video.frame_rate) * _seconds(video, screens_ms))
    return frames * (_ANALYSIS_BYTES_PER_FRAME + blocks * _ANALYSIS_BYTES_PER_BLOCK)


def format_size(size: int, *, up: bool = False) -> str:
    """In the units of Windows. `up`, for a minimum: what is shown is enough."""
    unit, name = (1024**3, "GB") if size >= 1024**3 else (1024**2, "MB")
    value = math.ceil(size / unit * 10) / 10 if up else size / unit
    return f"{value:.1f} {name}".replace(".", ",")
