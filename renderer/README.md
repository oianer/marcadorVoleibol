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

## Generar el ejecutable

Con Python 3.12, PowerShell 7 y conexión, desde `renderer/`:

```powershell
./build.ps1
./smoke-test.ps1
```

`build.ps1` descarga la compilación de FFmpeg fijada en `fetch-ffmpeg.ps1` (se comprueba su huella) y deja en `dist/` la carpeta del programa, con FFmpeg y las licencias, y su ZIP. `smoke-test.ps1` genera un vídeo con ese programa sin Python ni FFmpeg en el PATH; con `-App <carpeta>` prueba otra copia.

## Publicar una versión

1. Cambiar `__version__` en `src/volleyscore_renderer/__init__.py` y fusionar en `main`.
2. Crear y subir la etiqueta `v` seguida de esa versión (`git tag v1.0.0`, `git push origin v1.0.0`).
3. El flujo «Ejecutable de Windows» empaqueta, prueba y deja una release en borrador. Descargar su ZIP, probarlo y publicarla desde GitHub.

## Estructura

- `src/volleyscore_renderer/`: el programa.
  - `app.py` y `window.py`: arranque, registro y ventana.
  - `self_test.py`: `--self-test ZIP VIDEO CARPETA`, para probar el ejecutable sin pulsar nada.
  - `preflight.py`: errores y advertencias antes de empezar; es la entrada a los demás.
  - `project_package.py` y `safe_svg.py`: lectura segura del ZIP.
  - `ffmpeg_tools.py` y `video_info.py`: localización de FFmpeg y análisis del vídeo.
  - `placement.py` y `rasterizer.py`: posición y dibujo del marcador.
  - `overlay.py`: imágenes y lista temporal para FFmpeg, filtro de composición y MOV transparente.
  - `composition.py`: MP4 final, calidades y audio.
  - `render_job.py`: proceso completo, con progreso, cancelación y archivos parciales.
  - `result_check.py`: comprobación de los archivos generados.
- `tests/`: pruebas con `pytest`.
- `requirements*.txt`: versiones exactas.
- `bundle/`: aviso que acompaña al programa y notas de la release.
