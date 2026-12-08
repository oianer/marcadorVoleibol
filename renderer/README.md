# VolleyScore Renderer

Programa para Windows que lee el ZIP de VolleyScore Studio y genera el vídeo con el marcador. Por ahora no tiene ventana: el proceso se inicia con `render_job.render`.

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
  - `preflight.py`: errores y advertencias antes de empezar; es la entrada a los demás.
  - `project_package.py` y `safe_svg.py`: lectura segura del ZIP.
  - `ffmpeg_tools.py` y `video_info.py`: localización de FFmpeg y análisis del vídeo.
  - `placement.py` y `rasterizer.py`: posición y dibujo del marcador.
  - `overlay.py`: imágenes y lista temporal para FFmpeg, filtro de composición y MOV transparente.
  - `composition.py`: MP4 final, calidades y audio.
  - `render_job.py`: proceso completo, con progreso, cancelación y archivos parciales.
  - `result_check.py`: comprobación de los archivos generados.
- `tests/`: pruebas con `pytest`.
- `requirements.txt` y `requirements-dev.txt`: versiones exactas.
