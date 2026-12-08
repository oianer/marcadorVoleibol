"""Part of `--self-test`: opens the interface, creates a project as a user would and closes the window."""

import json
import logging
import os
import tempfile
import time
from pathlib import Path
from threading import Timer

from .desktop import DesktopWindow

_log = logging.getLogger(__name__)
_TIMEOUT_SECONDS = 120
NAME = "Prueba Peñón"
_CREATE = """
(() => {
  const name = document.querySelector('input[name=name]');
  if (!name) return false;
  name.value = %s;
  name.form.requestSubmit();
  return true;
})()
"""


def interface_test() -> int:
    """Exit code: 0 if the project reached the disk and the window closed."""
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        saved: list[str] = []
        timer = Timer(_TIMEOUT_SECONDS, _give_up)
        timer.daemon = True
        timer.start()
        desktop = DesktopWindow(Path(folder), hidden=True)

        def use() -> None:
            try:
                _until(lambda: desktop.window.evaluate_js(_CREATE % json.dumps(NAME)))
                projects = Path(folder) / "projects"
                _until(lambda: list(projects.glob("*.json")))
                saved.append(next(projects.glob("*.json")).read_text(encoding="utf-8"))
            except Exception:
                _log.exception("The interface failed")
            finally:
                # As the user does: the page is asked first.
                desktop.window.destroy()

        desktop.run(use)
        timer.cancel()
        correct = bool(saved) and NAME in saved[0]
        _log.info("Interface test: %s", "passed" if correct else "failed")
        return 0 if correct else 1


def _until(condition) -> None:
    deadline = time.monotonic() + _TIMEOUT_SECONDS / 2
    while not condition():
        if time.monotonic() > deadline:
            raise TimeoutError
        time.sleep(0.1)


def _give_up() -> None:
    _log.error("Interface test: too slow")
    logging.shutdown()
    os._exit(3)
