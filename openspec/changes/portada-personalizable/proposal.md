# Proposal

## Why

La portada es hoy una plantilla fija: los datos del partido apilados en el centro, sobre el color de fondo del diseño, en una pantalla que va antes de la grabación. No se puede mover nada, añadir el cartel del torneo o el escudo de la federación, ni hacer que la portada aparezca encima de las primeras imágenes del partido, que es como lo hacen las retransmisiones.

## What Changes

- **Editor de la portada**: la vista previa de la portada pasa a ser editable. Cada elemento (competición y categoría, nombre del partido, escudo y nombre de cada equipo, «vs», fecha y hora, lugar, nota) se puede mover arrastrándolo, cambiar de tamaño, alinear, ocultar y cambiar de color. Guías de centrado al arrastrar, flechas del teclado como en el marcador y «Restablecer».
- **Elementos añadidos**: textos libres e imágenes propias (cartel del torneo, escudo de la federación, un patrocinador), tantos como se quiera, con las mismas acciones y con orden de capas («Traer delante», «Enviar atrás»).
- **Plantillas de partida**: «Clásica» (la de hoy, que es la que tienen todos los proyectos), «Cara a cara» (escudos grandes a los lados) y «Franja inferior» (pensada para ir sobre el vídeo). Elegir una plantilla recoloca los elementos; lo añadido se conserva.
- **Fondo**: color liso, degradado de dos colores, imagen propia (ajustada o recortada) o el primer fotograma de la grabación, con un velo de color de opacidad regulable encima.
- **Portada sobre el vídeo**: nueva forma de mostrarla, «Encima del vídeo», en la que la portada se dibuja con fondo transparente o semitransparente sobre los primeros segundos de la grabación, sin alargar el vídeo. Por defecto aparece al empezar la grabación; se puede elegir otro momento. Mientras se ve, el marcador no se muestra. Entra y sale con un fundido.
- La alineación no cambia: sigue siendo una pantalla aparte antes de la grabación.
- Los proyectos existentes se ven exactamente igual que hoy: su portada es la plantilla «Clásica» sin cambios.

## Capabilities

### New Capabilities

- `cover-editor`: el editor de la portada: elementos, plantillas, fondos, imágenes añadidas, capas y vista previa editable.

### Modified Capabilities

- `match-presentation`: los datos de la portada pasan a ser elementos colocables; la portada puede ir antes de la grabación o encima de ella, y la duración, el orden de las pantallas y el desplazamiento de los tiempos dependen de eso.
- `video-composition`: con la portada encima del vídeo no se añade tiempo al principio, y el audio solo se recodifica si hay pantallas antes de la grabación.
- `project-import-export`: la versión del paquete sube solo para los proyectos que usan una portada personalizada.

## Impact

- `web/src/domain/`: `project.ts` (modelo de la portada), `presentation.ts` y `presentation-svg.ts` (dibujo a partir de elementos), migración de proyectos guardados, `package-format.ts` y exportación de imágenes de la portada.
- `web/src/components/presentation-preview.ts` y un editor nuevo; la pantalla «Presentación».
- `renderer/src/volleyscore_renderer/`: `project_package.py`, `intro.py`, `overlay.py` / `composition.py` (capa superpuesta a pantalla completa con fundido) y sus pruebas.
- `docs/formato-proyecto.md`, `docs/documento-funcional.md`, `docs/guia-de-uso.md` y capturas de la presentación.
- El cambio `patrocinadores-en-el-video` reutiliza la capa a pantalla completa que introduce este; va después.
