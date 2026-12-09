"""What `build.ps1` records when it packages the program: the date of the commit it was built from."""

import json
import sys
from pathlib import Path

from . import __version__

_FILE = "build-info.json"


def read_build_date(folder: Path) -> str | None:
    """`AAAA-MM-DD`, or `None` if the folder has no valid record (running from the source code)."""
    try:
        date = json.loads((folder / _FILE).read_text(encoding="utf-8")).get("date")
    except (OSError, ValueError, AttributeError):
        return None
    return date if isinstance(date, str) and date else None


def build_date() -> str | None:
    if not getattr(sys, "frozen", False):
        return None
    return read_build_date(Path(sys._MEIPASS))


def app_info() -> dict:
    return {"version": __version__, "date": build_date()}
