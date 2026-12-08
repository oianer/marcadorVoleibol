"""Starts the program: the technical log and the window."""

import ctypes
import logging
import os
import sys
import tempfile
import tkinter as tk
from logging.handlers import RotatingFileHandler
from pathlib import Path

from . import __version__
from .self_test import OPTION, self_test
from .window import MainWindow

_log = logging.getLogger(__name__)
_MAX_LOG_BYTES = 1_000_000


def log_folder() -> Path:
    base = os.environ.get("LOCALAPPDATA") or tempfile.gettempdir()
    return Path(base) / "VolleyScore Renderer"


def start_log(folder: Path) -> Path | None:
    """`None` if it cannot be written; the program works without it."""
    path = folder / "registro.txt"
    try:
        folder.mkdir(parents=True, exist_ok=True)
        handler = RotatingFileHandler(path, maxBytes=_MAX_LOG_BYTES, backupCount=2, encoding="utf-8")
    except OSError:
        return None
    handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(name)s: %(message)s"))
    root = logging.getLogger()
    root.addHandler(handler)
    root.setLevel(logging.INFO)
    return path


def _sharp_text() -> None:
    """Otherwise Windows enlarges the window as a picture on screens with scaling."""
    if sys.platform == "win32":
        try:
            ctypes.windll.shcore.SetProcessDpiAwareness(1)
        except (AttributeError, OSError):
            _log.warning("Could not set the DPI awareness")


def main() -> None:
    log_file = start_log(log_folder())
    _log.info("VolleyScore Renderer %s", __version__)
    if sys.argv[1:2] == [OPTION]:
        sys.exit(self_test(sys.argv[2:], log_file))
    _sharp_text()
    root = tk.Tk()
    # There is no console where Tkinter could print them.
    root.report_callback_exception = lambda *error: _log.error("Error in the window", exc_info=error)
    MainWindow(root, log_file)
    root.update_idletasks()
    root.minsize(root.winfo_reqwidth(), root.winfo_reqheight())
    root.mainloop()
