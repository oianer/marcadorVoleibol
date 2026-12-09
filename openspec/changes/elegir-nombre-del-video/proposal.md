# Proposal

## Why

El MP4 se llama siempre como el partido con ` - marcador` al final y no se puede cambiar. Se quiere elegir el nombre y no tener que decidir nada cuando ya existe otro archivo igual.

## What Changes

- La sección «Vídeo» permite escribir el nombre del MP4. Por defecto es el nombre del partido.
- **BREAKING** El nombre por defecto deja de llevar ` - marcador`.
- Si el nombre está ocupado en la carpeta de destino, se guarda con ` (1)`, ` (2)`… antes de la extensión.
- **BREAKING** Desaparece la pregunta «Reemplazar»: no se sobrescribe ningún archivo.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `windows-desktop-app`: se puede elegir el nombre del vídeo.
- `video-composition`: en lugar de pedir confirmación para reemplazar, nunca se reemplaza.

## Impact

- `renderer/`: `video_job.py`, `render_job.py`, `bridge.py`, sus pruebas y `smoke-test.ps1`.
- `web/`: `video-view.ts`, `video-settings.ts`, `desktop.ts` y sus pruebas.
- `docs/guia-de-uso.md`.
- El ZIP del proyecto no cambia.
