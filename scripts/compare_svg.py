"""Compara el marcador que dibuja el navegador con el que genera resvg.

Necesita Chrome o Edge, Node y:  py -3.12 -m pip install resvg_py==0.5.0 pillow numpy
Uso:  python scripts/compare_svg.py <carpeta para las imágenes>

Cada píxel debe estar, con una tolerancia, entre el mínimo y el máximo de sus vecinos en la otra
imagen: así se admite el suavizado de bordes, pero no desplazamientos, textos ni colores distintos.
"""

import base64
import io
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

import numpy as np
import resvg_py
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PORT = 5199
URL = f"http://localhost:{PORT}/svg-comparison/"
TOLERANCE = 48  # de 255
MAX_BAD = 0.005  # proporción de píxeles


def find_browser() -> str:
    for base in (os.environ["ProgramFiles"], os.environ["ProgramFiles(x86)"]):
        for path in ("Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe"):
            if (Path(base) / path).exists():
                return str(Path(base) / path)
    sys.exit("No se encuentra Chrome ni Edge.")


def browse(browser: str, *args: str) -> str:
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
        command = [browser, "--headless", "--disable-gpu", f"--user-data-dir={profile}",
                   "--force-device-scale-factor=1", "--hide-scrollbars", "--no-first-run",
                   "--virtual-time-budget=1000000", *args, URL]
        return subprocess.run(command, capture_output=True, encoding="utf-8", timeout=120).stdout


def box_of(sample: dict) -> tuple[int, int, int, int]:
    x, y = sample["x"], sample["y"]
    return x, y, x + sample["width"], y + sample["height"]


def resized(svg: str, width: int, height: int) -> str:
    """Los parámetros `width` y `height` de resvg_py pueden desviarse un píxel; los atributos, no."""
    return re.sub(r' width="[^"]*" height="[^"]*"', f' width="{width}" height="{height}"', svg, count=1)


def premultiplied(image: Image.Image) -> np.ndarray:
    pixels = np.asarray(image.convert("RGBA")).astype(float)
    pixels[..., :3] *= pixels[..., 3:] / 255
    return pixels


def neighbours(pixels: np.ndarray) -> np.ndarray:
    # Fuera de la imagen todo es transparente.
    padded = np.pad(pixels, ((1, 1), (1, 1), (0, 0)))
    h, w = pixels.shape[:2]
    return np.stack([padded[dy:dy + h, dx:dx + w] for dy in range(3) for dx in range(3)])


def mismatches(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    around = neighbours(b)
    below = a < around.min(axis=0) - TOLERANCE
    above = a > around.max(axis=0) + TOLERANCE
    return (below | above).any(axis=2)


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    browser = find_browser()
    vite = subprocess.Popen(["node", "node_modules/vite/bin/vite.js", "--port", str(PORT), "--strictPort"],
                            cwd=ROOT / "web", stdout=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try:
                urllib.request.urlopen(URL).close()
                break
            except OSError:
                time.sleep(0.5)
        # El tiempo virtual de Chrome a veces se agota antes de que carguen las fuentes.
        for _ in range(5):
            found = re.search(r'id="samples">([^<]+)<', browse(browser, "--dump-dom"))
            if found:
                break
        else:
            sys.exit("La página no ha generado las muestras.")
        samples = json.loads(base64.b64decode(found[1]))
        height = max(s["y"] + s["height"] for s in samples)
        width = max(s["x"] + s["width"] for s in samples)
        shot = out / "browser.png"
        for _ in range(5):
            browse(browser, f"--screenshot={shot.resolve()}", f"--window-size={width},{height}",
                   "--default-background-color=00000000")
            page = Image.open(shot).convert("RGBA")
            # Si falta alguna muestra, la captura está a medias.
            if all(page.crop(box_of(sample)).getbbox() for sample in samples):
                break
        else:
            sys.exit("La captura del navegador está incompleta.")
    finally:
        vite.terminate()

    fonts = [str(path) for path in sorted((ROOT / "fonts").rglob("*.ttf"))]
    failed = 0
    for index, sample in enumerate(samples):
        in_browser = page.crop(box_of(sample))
        png = resvg_py.svg_to_bytes(svg_string=resized(sample["svg"], sample["width"], sample["height"]),
                                    skip_system_fonts=True, font_files=fonts)
        in_resvg = Image.open(io.BytesIO(bytes(png)))
        if in_resvg.size != in_browser.size:
            sys.exit(f"{sample['name']}: {in_resvg.size} en vez de {in_browser.size}")
        a, b = premultiplied(in_browser), premultiplied(in_resvg)
        wrong = mismatches(a, b) | mismatches(b, a)
        bad = wrong.mean()
        ok = bad <= MAX_BAD
        failed += not ok
        print(f"{'bien' if ok else 'MAL '} {bad:8.4%}  media {np.abs(a - b).mean():5.2f}  {sample['name']}")
        stack = Image.new("RGBA", (in_browser.width, in_browser.height * 3), "#888888")
        stack.alpha_composite(in_browser.convert("RGBA"), (0, 0))
        stack.alpha_composite(in_resvg.convert("RGBA"), (0, in_browser.height))
        stack.paste(Image.fromarray((wrong * 255).astype(np.uint8)), (0, in_browser.height * 2))
        stack.save(out / f"{index:02d} {sample['name']}.png")
    print(f"{len(samples) - failed} de {len(samples)} iguales")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
