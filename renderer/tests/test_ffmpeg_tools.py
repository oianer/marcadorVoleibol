import os
import sys

import pytest

from volleyscore_renderer.errors import RendererError
from volleyscore_renderer.ffmpeg_tools import find_ffmpeg, run_tool

SUFFIX = ".exe" if os.name == "nt" else ""


def add_tools(folder, *names):
    folder.mkdir(exist_ok=True)
    for name in names or ("ffmpeg", "ffprobe"):
        (folder / f"{name}{SUFFIX}").touch()
    return folder


def test_prefers_the_ones_next_to_the_program(tmp_path):
    program, other = add_tools(tmp_path / "program"), add_tools(tmp_path / "other")
    tools = find_ffmpeg(program, str(other))
    assert tools.ffmpeg.parent == tools.ffprobe.parent == program


def test_next_to_the_packaged_executable(tmp_path, monkeypatch):
    program = add_tools(tmp_path / "program")
    monkeypatch.setattr(sys, "frozen", True, raising=False)
    monkeypatch.setattr(sys, "executable", str(program / "VolleyScore.exe"))
    assert find_ffmpeg(search_path="").ffmpeg.parent == program


def test_path(tmp_path):
    incomplete = add_tools(tmp_path / "incomplete", "ffmpeg")
    complete = add_tools(tmp_path / "complete")
    path = os.pathsep.join(["", str(tmp_path / "missing"), str(incomplete), f'"{complete}"'])
    assert find_ffmpeg(incomplete, path).ffmpeg.parent == complete


def test_never_in_the_current_folder(tmp_path, monkeypatch):
    monkeypatch.chdir(add_tools(tmp_path / "downloads"))
    with pytest.raises(RendererError, match="No se encuentra FFmpeg.*Copia ffmpeg.exe y ffprobe.exe"):
        find_ffmpeg(tmp_path, os.pathsep.join(["", "."]))


def test_not_executable(tmp_path):
    tools = find_ffmpeg(add_tools(tmp_path / "program"), "")
    with pytest.raises(RendererError, match="No se ha podido ejecutar ffmpeg"):
        run_tool(tools.ffmpeg, timeout=5)
