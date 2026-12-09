# Proposal

## Why

No hay forma de saber desde la aplicación qué versión del `.exe` se está usando ni de cuándo es, ni para comprobar si está al día ni para decirlo al informar de un problema (#93). La versión solo aparece en el registro y la interfaz tiene su propia constante (`0.0.0`, de `web/package.json`), que además es la que se escribe en los proyectos exportados.

## What Changes

- Una sola fuente de la versión: `__version__` de `renderer/src/volleyscore_renderer/__init__.py`, la que ya comprueban `build.ps1` y `release.yml` contra la etiqueta. La interfaz la toma de ahí al compilarse y deja de depender de `web/package.json`; los proyectos exportados llevan la versión real.
- La fecha de la versión es la del commit con el que se compila, fijada por `build.ps1` al empaquetar; en desarrollo se indica «desarrollo».
- El pie de la pantalla de inicio muestra «VolleyScore 1.0.0 · 9 dic 2026» (en un navegador, solo la versión) y el registro guarda la versión y la fecha al arrancar.

Fuera de alcance: comprobar si hay una versión más reciente y avisar.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `windows-desktop-app`: versión y fecha visibles.

## Impact

- **Renderer**: `build.ps1` (fecha del commit), un módulo pequeño que la lee, el puente (`app_info`) y el registro de arranque.
- **Web**: `vite.config.ts` (versión desde `__init__.py`), `app-info.ts`, servicio `desktop.ts` y pantalla de inicio.
- **Formato**: `metadata/version.json` pasa a llevar la versión real en lugar de `0.0.0`; sin cambio de esquema.
