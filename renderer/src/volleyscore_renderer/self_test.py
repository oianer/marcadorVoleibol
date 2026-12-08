"""`--self-test ZIP VIDEO FOLDER`: generates both files through the window, without showing it.

It is how the packaged program is checked, as it has no console and nobody to click on it.
"""

import logging
import time
import tkinter as tk
from pathlib import Path

from .window import Dialogs, MainWindow

OPTION = "--self-test"
_TIMEOUT_SECONDS = 600
_log = logging.getLogger(__name__)


class _Answers(Dialogs):
    """Instead of the user. Whatever would need a confirmation is not done: nothing gets replaced."""

    def __init__(self, package: str, video: str, folder: str):
        self._files = [package, video]
        self._folder = folder

    def open_file(self, parent, title, types, folder) -> str:
        return self._files.pop(0)

    def open_folder(self, parent, title, folder) -> str:
        return self._folder

    def confirm(self, parent, title, message) -> bool:
        _log.error("The self-test cannot answer: %s", message)
        return False

    def error(self, parent, title, message) -> None:
        _log.error("%s", message)


def self_test(args: list[str], log_file: Path | None) -> int:
    """Exit code: 0 if both files were generated."""
    try:
        package, video, folder = args
        root = tk.Tk()
        root.withdraw()
        window = MainWindow(root, log_file, _Answers(package, video, folder))
        window.choose_package()
        window.choose_video()
        window.choose_folder()
        window.output.set("both")
        _wait(root, lambda: window.analyzing)
        window.start()
        _wait(root, lambda: window.running)
        phase = window.phase_label.cget("text")
        _log.info("Self-test: %s\n%s", phase, window.report.get("1.0", "end").strip())
        window.close()
        return 0 if phase == "Terminado" else 1
    except Exception:
        _log.exception("Self-test failed")
        return 1


def _wait(root: tk.Tk, busy) -> None:
    deadline = time.monotonic() + _TIMEOUT_SECONDS
    while busy():
        if time.monotonic() > deadline:
            raise TimeoutError("The window is still busy")
        root.update()
        time.sleep(0.05)
