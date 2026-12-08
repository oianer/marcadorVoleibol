"""Draws the SVG of the scoreboard. The only module that knows resvg (D2)."""

import sys
import xml.etree.ElementTree as ET
from functools import cache
from pathlib import Path

import resvg_py

from .errors import RendererError

_NAMESPACE = "http://www.w3.org/2000/svg"


def rasterize(svg: str, width: int, height: int) -> bytes:
    """RGBA PNG of exactly that size. The SVG must have passed `check_svg`."""
    try:
        return bytes(
            resvg_py.svg_to_bytes(
                svg_string=_resized(svg, width, height), skip_system_fonts=True, font_files=_font_files()
            )
        )
    except ValueError as error:
        raise RendererError("No se ha podido dibujar el marcador.") from error


def transparent(width: int, height: int) -> bytes:
    return rasterize(f'<svg xmlns="{_NAMESPACE}" width="1" height="1"/>', width, height)


def _resized(svg: str, width: int, height: int) -> str:
    """In the attributes: the parameters of resvg_py may be one pixel off (D2)."""
    root = ET.fromstring(svg)
    if "viewBox" not in root.attrib:
        root.set("viewBox", f"0 0 {root.get('width')} {root.get('height')}")
    root.set("width", str(width))
    root.set("height", str(height))
    ET.register_namespace("", _NAMESPACE)
    return ET.tostring(root, encoding="unicode")


@cache
def _font_files() -> list[str]:
    # PyInstaller unpacks the data files in `_MEIPASS`.
    bundle = getattr(sys, "_MEIPASS", None)
    root = Path(bundle) if bundle else Path(__file__).resolve().parents[3]
    files = [str(path) for path in sorted((root / "fonts").rglob("*.ttf"))]
    if not files:
        # resvg would leave out the texts without saying so.
        raise RendererError("Faltan las tipografías del marcador. Vuelve a instalar VolleyScore Renderer.")
    return files
