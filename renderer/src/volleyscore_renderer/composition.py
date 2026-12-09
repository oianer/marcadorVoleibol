"""The final MP4: the intro, the video with the scoreboard, and its audio (D3, D12, F2)."""

from dataclasses import dataclass
from pathlib import Path

from .errors import RendererError
from .intro import IntroImages, audio_filter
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


def mp4_args(
    video: VideoInfo, overlay: Overlay, quality: Quality, output: Path, intro: IntroImages | None = None
) -> list[str]:
    """To be run in the overlay folder, where the intro images also are.

    Without intro, the same command as before it existed.
    """
    if video.width % 2 or video.height % 2:
        raise RendererError(
            f"El vídeo mide {video.width}x{video.height} píxeles y el vídeo final solo admite medidas pares."
        )
    graph = composition_filter(video, overlay, intro)
    audio = []
    for number, stream in enumerate(_audio_streams(video)):
        if intro:
            # Copying cannot add the silence (F2).
            label = f"[audio{number}]"
            graph += ";" + audio_filter(f"[0:a:{stream}]", intro, label)
            audio += ["-map", label, f"-c:a:{number}", "aac", f"-b:a:{number}", f"{_AUDIO_KBPS}k"]
            continue
        audio += ["-map", f"0:a:{stream}"]
        if video.audio_codecs[stream] in _COPIED_AUDIO:
            audio += [f"-c:a:{number}", "copy"]
        else:
            audio += [
                f"-c:a:{number}", "aac", f"-b:a:{number}", f"{_AUDIO_KBPS}k",
                # Gaps become silence; otherwise what follows would be heard too early.
                f"-filter:a:{number}", "aresample=async=1",
            ]  # fmt: skip
    return [
        *LOCAL_ONLY, "-i", str(video.path), *overlay.input_args, *(intro.input_args if intro else ()),
        "-filter_complex", graph, "-map", "[out]",
        "-c:v", "libx264", "-preset", quality.preset, "-crf", str(quality.crf), "-pix_fmt", "yuv420p",
        *KEEP_TIMESTAMPS, *audio, "-movflags", "+faststart", "-f", "mp4", str(output.absolute()),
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


def estimate_mp4_bytes(video: VideoInfo, quality: Quality, intro_ms: int = 0) -> int:
    seconds = video.duration_ms / 1000
    bits = video.width * video.height * float(video.frame_rate) * seconds * quality.bits_per_pixel
    ordinary, original = bits / 8, video.path.stat().st_size
    # A simple picture takes up little in both, and a complex one a lot; but the original may be hardly
    # compressed.
    picture = min(ordinary, original * 3) if original < ordinary else min(original, ordinary * 4)
    # The intro is still: it is counted as the recording, which is more than it takes.
    picture *= 1 + intro_ms / max(1, video.duration_ms)
    audio_seconds = seconds + intro_ms / 1000
    return round(picture + audio_stream_count(video) * _AUDIO_KBPS * 1000 / 8 * audio_seconds)
