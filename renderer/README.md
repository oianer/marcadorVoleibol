# VolleyScore Renderer

Programa para Windows que lee el ZIP de VolleyScore Studio y genera el vídeo con el marcador. Todavía es solo la base del proyecto.

## Requisitos

- Python 3.12.
- FFmpeg y ffprobe en el PATH, con `libx264` (por ejemplo, las compilaciones de <https://www.gyan.dev/ffmpeg/builds/>).

## Preparar y comprobar

Desde `renderer/`, en PowerShell:

```powershell
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
ruff check
pytest
```

Las pruebas fallan, no se omiten, si falta FFmpeg.

## Estructura

- `src/volleyscore_renderer/`: el programa.
- `tests/`: pruebas con `pytest`.
- `requirements.txt` y `requirements-dev.txt`: versiones exactas.
