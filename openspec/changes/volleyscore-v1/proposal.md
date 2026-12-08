# Proposal

## Why

Las grabaciones de partidos de voleibol guardadas en Google Drive no muestran el marcador. Se necesita una forma gratuita y sencilla de añadirlo a vídeos ya existentes, sin subirlos a ningún servidor y sin saber usar FFmpeg.

## What Changes

- Nueva aplicación web estática **VolleyScore Studio**: proyectos, equipos, reglas de voleibol, registro de puntos con tiempo manual o cronómetro, cronología editable, diseñador del marcador y exportación/importación en ZIP.
- Nueva aplicación de escritorio para Windows **VolleyScore Renderer**: lee el ZIP, valida, genera el overlay transparente y el MP4 final con FFmpeg.
- Nuevo **formato de paquete ZIP versionado**, único punto de contacto entre ambas.
- Integración continua, despliegue en Vercel y ejecutable para Windows.

Fuera de alcance: cargar o reproducir vídeo en la web, integración con Google Drive, cuentas, backend, procesamiento en la nube, rotaciones de jugadores, detección automática de puntos, edición avanzada y animaciones complejas.

## Capabilities

### New Capabilities

- `project-management`: crear, guardar, duplicar y eliminar proyectos en el navegador, y navegar entre secciones.
- `team-management`: nombres, colores y escudos de los equipos.
- `volleyball-rules`: formato, sets, final de set y de partido, y saque.
- `scoring-and-events`: panel de control, registro de puntos, deshacer/rehacer y eventos como fuente de verdad.
- `event-timeline`: tiempos de vídeo, cronómetro manual, vista y edición de la cronología, e inconsistencias.
- `scoreboard-designer`: diseño, personalización y vista previa del marcador.
- `project-import-export`: paquete ZIP, versionado, validación e importación.
- `renderer-project-reader`: lectura segura del paquete y validación frente al vídeo.
- `transparent-overlay-generation`: imágenes del marcador, sincronización y MOV con alfa.
- `video-composition`: MP4 final, calidad, audio y comprobaciones del resultado.
- `windows-desktop-app`: interfaz, progreso, cancelación, registro y distribución.

### Modified Capabilities

Ninguna: el proyecto es nuevo.

## Impact

- **Repositorio** nuevo `oianer/marcadorVoleibol` (monorepo): `web/`, `renderer/`, `fonts/`, `fixtures/`, `docs/`, `openspec/`.
- **Web**: TypeScript y Vite; única dependencia en ejecución `fflate` (ZIP, MIT).
- **Renderer**: Python 3.12, `resvg_py` (SVG a PNG), Tkinter y FFmpeg; PyInstaller para distribuir.
- **Servicios**: GitHub (Issues, Projects, Actions) y Vercel, en sus planes gratuitos.
