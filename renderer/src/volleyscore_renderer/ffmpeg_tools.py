"""Finds and runs FFmpeg."""

import os
import subprocess
import sys
from collections.abc import Iterable
from dataclasses import dataclass
from pathlib import Path

from .errors import RendererError

_SUFFIX = ".exe" if os.name == "nt" else ""


@dataclass(frozen=True)
class FFmpegTools:
    ffmpeg: Path
    ffprobe: Path


def find_ffmpeg(program_dir: Path | None = None, search_path: str | None = None) -> FFmpegTools:
    """Looks next to the program and then in the PATH (D11), for both tools in the same folder."""
    if program_dir is None and getattr(sys, "frozen", False):
        program_dir = Path(sys.executable).parent
    if search_path is None:
        search_path = os.environ.get("PATH", "")
    for folder in _folders(program_dir, search_path):
        tools = FFmpegTools(folder / f"ffmpeg{_SUFFIX}", folder / f"ffprobe{_SUFFIX}")
        if tools.ffmpeg.is_file() and tools.ffprobe.is_file():
            return tools
    raise RendererError(
        "No se encuentra FFmpeg, necesario para procesar el vídeo. Copia ffmpeg.exe y ffprobe.exe en la "
        "carpeta de VolleyScore Renderer. Se descargan de https://www.gyan.dev/ffmpeg/builds/"
    )


def _folders(program_dir: Path | None, search_path: str) -> Iterable[Path]:
    """Not `shutil.which`: on Windows it looks first in the current folder, where anything could be."""
    if program_dir is not None:
        yield program_dir
    for entry in search_path.split(os.pathsep):
        folder = Path(entry.strip('"'))
        if folder.is_absolute():
            yield folder


def run_tool(
    program: Path, *args: str, timeout: float | None, cwd: Path | None = None
) -> subprocess.CompletedProcess[str]:
    """Without a console window. Raises `RendererError` if it cannot be run or does not finish."""
    try:
        return subprocess.run(
            [str(program), *args],
            stdin=subprocess.DEVNULL,
            capture_output=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
            cwd=cwd,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    except subprocess.TimeoutExpired as error:
        raise RendererError("FFmpeg tarda demasiado en leer el vídeo.") from error
    except OSError as error:
        raise RendererError(f"No se ha podido ejecutar {program.name}.") from error
