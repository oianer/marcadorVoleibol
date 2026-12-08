"""The window of the program, which shows the interface of `web/` (G1)."""

import logging
import sys
from collections.abc import Callable
from pathlib import Path
from threading import Event, Thread, Timer

import webview

from .bridge import Bridge
from .errors import RendererError
from .local_server import LocalServer
from .storage import Storage

_log = logging.getLogger(__name__)
TITLE = "VolleyScore"
_CLOSE_EVENT = "volleyscore-close"
_ANSWER_SECONDS = 5
_CLOSE_DELAY_SECONDS = 0.2


def interface_folder() -> Path:
    """The compiled `web/`: inside the executable or, from the source code, where Vite leaves it."""
    if getattr(sys, "frozen", False):
        folder = Path(sys._MEIPASS) / "interface"
    else:
        folder = Path(__file__).resolve().parents[3] / "web" / "dist"
    if not (folder / "index.html").is_file():
        raise RendererError("Falta la interfaz del programa. Vuelve a descargar VolleyScore.")
    return folder


class DesktopWindow:
    def __init__(self, data_folder: Path, hidden: bool = False):
        self.server = LocalServer(interface_folder())
        bridge = Bridge(Storage(data_folder), self._ask_where_to_save, self._page_is_ready, self._close)
        self._page_ready = False
        self._can_close = False
        self.window = webview.create_window(
            TITLE,
            f"{self.server.url}?desktop",
            js_api=bridge,
            width=1280,
            height=860,
            min_size=(400, 500),
            text_select=True,
            zoomable=True,
            hidden=hidden,
        )
        self.window.events.closing += self._closing

    def run(self, started: Callable[[], None] | None = None) -> None:
        """Until it is closed. `started` runs in another thread."""
        try:
            webview.start(started, gui="edgechromium")
        finally:
            self.server.close()

    @property
    def handle(self) -> int | None:
        native = self.window.native
        return native.Handle.ToInt64() if native else None

    def _ask_where_to_save(self, name: str) -> str | None:
        chosen = self.window.create_file_dialog(
            webview.FileDialog.SAVE, save_filename=name, file_types=("Proyecto de VolleyScore (*.zip)",)
        )
        if not chosen:
            return None
        return chosen if isinstance(chosen, str) else chosen[0]

    # --- Closing ---

    def _page_is_ready(self) -> None:
        self._page_ready = True

    def _closing(self) -> bool:
        """The page may have something to save or to ask. It cannot be waited for here: it would be frozen."""
        if self._can_close or not self._page_ready:
            return True
        Thread(target=self._ask_the_page, daemon=True).start()
        return False

    def _ask_the_page(self) -> None:
        answered = Event()

        def ask() -> None:
            if self.window.evaluate_js(f"window.dispatchEvent(new Event('{_CLOSE_EVENT}'))") is not None:
                answered.set()

        Thread(target=ask, daemon=True).start()
        if not answered.wait(_ANSWER_SECONDS):
            _log.error("The page does not answer; closing")
            self._close()

    def _close(self) -> None:
        self._can_close = True
        # A little later, once the call of the page that asks for it has been answered.
        timer = Timer(_CLOSE_DELAY_SECONDS, self.window.destroy)
        timer.daemon = True
        timer.start()
