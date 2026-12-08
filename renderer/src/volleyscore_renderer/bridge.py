"""What the interface can ask Python for (G3). Its counterpart is `web/src/services/desktop.ts`.

Each public method can be called from JavaScript, in a thread of its own; an exception rejects its promise.
"""

import base64
import logging
import os
import subprocess
import sys
from collections.abc import Callable
from pathlib import Path

from .storage import Storage, write_safely

_log = logging.getLogger(__name__)
GENERATOR_OPTION = "--generator"


class Bridge:
    # pywebview would look for functions inside anything public.
    def __init__(
        self,
        storage: Storage,
        ask_where_to_save: Callable[[str], str | None],
        on_page_ready: Callable[[], None],
        close: Callable[[], None],
    ):
        self._storage = storage
        self._ask_where_to_save = ask_where_to_save
        self._on_page_ready = on_page_ready
        self._close = close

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
        chosen = self._ask_where_to_save(Path(name).name)
        if not chosen:
            return None
        write_safely(Path(chosen), data)
        return chosen

    def open_generator(self):
        """The window that generates the video, until the interface does it."""
        command = [sys.executable] if getattr(sys, "frozen", False) else _from_source()
        # As another program: it must not share this one's temporary files (PyInstaller).
        environment = os.environ | {"PYINSTALLER_RESET_ENVIRONMENT": "1"}
        subprocess.Popen([*command, GENERATOR_OPTION], env=environment)

    def page_ready(self):
        """From now on, the page decides whether the window can be closed."""
        self._on_page_ready()

    def close_window(self):
        self._close()


def _from_source() -> list[str]:
    return [sys.executable, "-m", __package__]
