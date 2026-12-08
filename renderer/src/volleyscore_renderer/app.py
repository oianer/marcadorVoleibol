"""Starts the program: the technical log and the window (or, with an option, something else)."""

import ctypes
import logging
import os
import sys
import tempfile
import tkinter as tk
from logging.handlers import RotatingFileHandler
from pathlib import Path

from . import __version__, webview2
from .bridge import GENERATOR_OPTION
from .desktop import TITLE, DesktopWindow
from .errors import RendererError
from .interface_test import interface_test
from .self_test import OPTION, self_test
from .single_instance import SingleInstance, bring_to_front
from .window import MainWindow

_log = logging.getLogger(__name__)
_MAX_LOG_BYTES = 1_000_000
_ERROR_ICON = 0x10


def data_folder() -> Path:
    base = os.environ.get("LOCALAPPDATA") or tempfile.gettempdir()
    return Path(base) / "VolleyScore"


def start_log(folder: Path, name: str = "registro.txt") -> Path | None:
    """`None` if it cannot be written; the program works without it."""
    path = folder / name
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


def _generator(log_file: Path | None) -> None:
    _sharp_text()
    root = tk.Tk()
    # There is no console where Tkinter could print them.
    root.report_callback_exception = lambda *error: _log.error("Error in the window", exc_info=error)
    MainWindow(root, log_file)
    root.update_idletasks()
    root.minsize(root.winfo_reqwidth(), root.winfo_reqheight())
    root.mainloop()


def _desktop() -> None:
    if not webview2.is_installed():
        _log.error("WebView2 is not installed")
        webview2.explain_missing()
        return
    instance = SingleInstance()
    try:
        if not instance.is_first:
            instance.call_first()
            return
        desktop = DesktopWindow(data_folder())

        def show() -> None:
            if handle := desktop.handle:
                bring_to_front(handle)

        instance.on_call(show)
        desktop.run()
    finally:
        instance.close()


def main() -> None:
    option = sys.argv[1] if len(sys.argv) > 1 else None
    # The generator is another program as far as the log file is concerned: they cannot share it.
    log_name = "registro-generador.txt" if option == GENERATOR_OPTION else "registro.txt"
    log_file = start_log(data_folder(), log_name)
    _log.info("VolleyScore %s", __version__)
    if option == OPTION:
        sys.exit(self_test(sys.argv[2:], log_file) or interface_test())
    if option == GENERATOR_OPTION:
        _generator(log_file)
        return
    try:
        _desktop()
    except RendererError as error:
        _fail(str(error))
    except Exception:
        _fail(f"No se ha podido abrir el programa. Los detalles están en:\n{log_file}")


def _fail(message: str) -> None:
    _log.exception("The program could not start")
    _show_error(message)
    sys.exit(1)


def _show_error(message: str) -> None:
    ctypes.windll.user32.MessageBoxW(None, message, TITLE, _ERROR_ICON)
