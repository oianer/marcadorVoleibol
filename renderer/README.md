# VolleyScore Renderer

Programa para Windows que lee el ZIP de VolleyScore Studio y genera el vídeo con el marcador.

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

Las pruebas fallan, no se omiten, si falta FFmpeg. Las de la ventana necesitan una sesión de escritorio.

## Abrir el programa

Con el entorno anterior activado, desde `renderer/`:

```powershell
$env:PYTHONPATH = "src"
python -m volleyscore_renderer
```

Se eligen el ZIP, el vídeo y la carpeta de destino (por defecto, la del vídeo). Los archivos se llaman como el partido, con ` - marcador` al final.

El registro técnico se guarda en `%LOCALAPPDATA%\VolleyScore Renderer\registro.txt` y se abre desde la ventana.

## Estructura

- `src/volleyscore_renderer/`: el programa.
  - `app.py` y `window.py`: arranque, registro y ventana.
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
