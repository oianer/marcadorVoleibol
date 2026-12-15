"""Draws the SVG of the scoreboard. The only module that knows resvg (D2)."""

import re
import sys
import xml.etree.ElementTree as ET
from functools import cache
from pathlib import Path

import resvg_py

from .errors import RendererError

_NAMESPACE = "http://www.w3.org/2000/svg"
_COLOR = re.compile(r"#[0-9a-fA-F]{6}")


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


def rasterize_screen(svg: str, width: int, height: int, background: str | None) -> bytes:
    """PNG of that size, with the drawing as large as fits, centered, over `background` (F1). Without it,
    transparent around the drawing and where it does not paint (P3, P4)."""
    if background is not None and not _COLOR.fullmatch(background):
        raise RendererError("No se ha podido dibujar la presentación.")
    screen = ET.fromstring(svg)
    design_width, design_height = float(screen.get("width")), float(screen.get("height"))
    if "viewBox" not in screen.attrib:
        screen.set("viewBox", f"0 0 {screen.get('width')} {screen.get('height')}")
    factor = min(width / design_width, height / design_height)
    fitted_width, fitted_height = design_width * factor, design_height * factor
    screen.set("x", f"{(width - fitted_width) / 2:g}")
    screen.set("y", f"{(height - fitted_height) / 2:g}")
    screen.set("width", f"{fitted_width:g}")
    screen.set("height", f"{fitted_height:g}")
    page = ET.Element(f"{{{_NAMESPACE}}}svg", width=str(width), height=str(height))
    if background is not None:
        ET.SubElement(page, f"{{{_NAMESPACE}}}rect", width=str(width), height=str(height), fill=background)
    page.append(screen)
    ET.register_namespace("", _NAMESPACE)
    return rasterize(ET.tostring(page, encoding="unicode"), width, height)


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
        raise RendererError("Faltan las tipografías del marcador. Vuelve a descargar Marcador.")
    return files
