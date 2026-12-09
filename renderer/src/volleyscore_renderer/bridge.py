"""What the interface can ask Python for (G3). Its counterpart is `web/src/services/desktop.ts`.

Each public method can be called from JavaScript, in a thread of its own; an exception rejects its promise.
"""

import base64
import os
from collections.abc import Callable
from pathlib import Path
from typing import Protocol

from .build_info import app_info
from .storage import Storage, write_safely
from .video_job import VideoJobs, check_video


class Host(Protocol):
    """The window. What is asked to the user is `None` if they cancel; `folder` is where to start."""

    def ask_where_to_save(self, name: str) -> str | None: ...
    def ask_video(self, folder: Path | None) -> str | None: ...
    def ask_folder(self, folder: Path | None) -> str | None: ...
    def play(self, video: Path) -> str: ...
    def page_is_ready(self) -> None: ...
    def close(self) -> None: ...


class Bridge:
    # pywebview would look for functions inside anything public.
    def __init__(
        self,
        storage: Storage,
        jobs: VideoJobs,
        host: Host,
        log_file: Path | None,
        open_path: Callable[[Path], object] = os.startfile,
    ):
        self._storage = storage
        self._jobs = jobs
        self._host = host
        self._log_file = log_file
        self._open_path = open_path

    # --- Program ---

    def app_info(self):
        """`{version, date}`; `date` is `None` unless it is the packaged program."""
        return app_info()

    # --- Projects ---

    def list_projects(self):
        return self._storage.list_projects()

    def read_project(self, project_id):
        return self._storage.read_project(project_id)

    def save_project(self, project_id, content):
        self._storage.save_project(project_id, content)

    def delete_project(self, project_id):
        self._storage.delete_project(project_id)

    def read_settings(self):
        return self._storage.read_settings()

    def save_settings(self, content):
        self._storage.save_settings(content)

    def save_zip(self, name, content):
        """`content` in base64. Returns the path, or `None` if the user cancels."""
        data = base64.b64decode(content, validate=True)
        chosen = self._host.ask_where_to_save(Path(name).name)
        if not chosen:
            return None
        write_safely(Path(chosen), data)
        return chosen

    # --- Video ---

    def choose_video(self, current):
        """`current`: the path chosen before, or `None`. Returns the new one, or `None` if cancelled."""
        return self._host.ask_video(_path(current).parent if current else None)

    def choose_folder(self, current):
        return self._host.ask_folder(_path(current) if current else None)

    def play_video(self, path):
        """The address from which the window can play it, or `None` if it is not there."""
        video = _path(path)
        return self._host.play(video) if video.is_file() else None

    def check_video(self, path):
        return check_video(_path(path))

    def prepare_video(self, project_id, content, video, folder, quality, name):
        """`content`: the ZIP of the project, in base64. `name`: of the result, or `None`."""
        if not isinstance(project_id, str):
            raise ValueError("Invalid project identifier")
        if name is not None and not isinstance(name, str):
            raise ValueError("Invalid name")
        package = base64.b64decode(content, validate=True)
        return self._jobs.prepare(project_id, package, _path(video), _path(folder), quality, name)

    def start_video(self, prepared_id):
        self._jobs.start(prepared_id)

    def video_status(self):
        return self._jobs.status()

    def cancel_video(self):
        self._jobs.cancel()

    def open_result_folder(self):
        result = self._jobs.result
        if result is None:
            raise ValueError("There is no result")
        self._open_path(result.parent)

    def open_log(self):
        if self._log_file is None:
            raise ValueError("There is no log")
        self._open_path(self._log_file)

    # --- Window ---

    def page_ready(self):
        """From now on, the page decides whether the window can be closed."""
        self._host.page_is_ready()

    def close_window(self):
        self._host.close()


def _path(value: object) -> Path:
    if not isinstance(value, str) or "\0" in value or not Path(value).is_absolute():
        raise ValueError("Invalid path")
    return Path(value)
