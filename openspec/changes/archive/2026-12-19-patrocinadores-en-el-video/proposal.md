# Proposal

## Why

Los clubes y torneos tienen patrocinadores a los que deben visibilidad, y el vídeo con marcador es lo que más se comparte. Hoy solo se puede añadir el marcador: para mostrar un patrocinador hay que editar el vídeo aparte, con otro programa, después de horas de generación.

## What Changes

- **Biblioteca de patrocinadores** en la aplicación: nombre, logo (PNG, JPEG, WebP o SVG, con la validación de los escudos) y un lema opcional. Se cargan una vez y sirven para todos los proyectos. Se puede exportar e importar como archivo para llevarla a otro equipo.
- **Piezas de patrocinio por proyecto**, en una pantalla nueva «Patrocinadores». Cada proyecto elige de la biblioteca qué patrocinadores usa y con qué piezas, combinables:
  - **Logo fijo** («mosca»): uno o varios logos juntos en una esquina o borde, con tamaño y opacidad, todo el partido o en un intervalo.
  - **Carrusel**: un hueco fijo en el que los logos se van turnando cada pocos segundos.
  - **Barra de desplazamiento**: una franja arriba o abajo por la que pasan logos y lemas de derecha a izquierda, con velocidad, color y opacidad de fondo; siempre o a intervalos (por ejemplo, 30 segundos cada 5 minutos).
  - **Cortinilla a intervalos**: un rótulo «Patrocina: …» que aparece cada cierto tiempo con un patrocinador cada vez, por turnos.
  - **En los tiempos muertos y entre sets**: un panel con todos los logos mientras dura un tiempo muerto (30 segundos por defecto) y durante el descanso entre sets, sacado de la cronología del partido.
  - **Pantalla final**: «Gracias a nuestros patrocinadores» con todos los logos, después de la grabación.
- **Respeto al marcador**: aviso si una pieza se solapa con el marcador; mientras la portada está encima del vídeo, las piezas no se ven.
- **Vista previa** sobre un fotograma, con una barra de tiempo para ver qué se ve en cada momento y la barra de desplazamiento en movimiento.
- Los patrocinadores también se pueden añadir como imagen en el editor de la portada, desde la biblioteca.
- Fuera de esta propuesta: patrocinadores en «Seguir», en anotar en directo o en la imagen del resultado; vídeos o animaciones como patrocinador; estadísticas de exposición.

## Capabilities

### New Capabilities

- `sponsor-library`: la biblioteca de patrocinadores de la aplicación: alta, edición, baja, exportar e importar.
- `sponsor-overlays`: las piezas de patrocinio de un proyecto, su configuración, su vista previa y cómo aparecen en el vídeo generado.

### Modified Capabilities

- `cover-editor`: «Añadir» ofrece también un patrocinador de la biblioteca.

## Impact

- `web/src/domain/`: modelo de patrocinadores y piezas en `project.ts`, cálculo de cuándo se ve cada pieza (a partir de los eventos), dibujo SVG de las piezas, `package-format.ts` y versión del paquete.
- `web/src/storage/`: almacén de la biblioteca, aparte de los proyectos.
- `web/src/app/`: pantalla «Patrocinadores», ruta y entrada en el menú del proyecto; gestión de la biblioteca desde la portada de la aplicación.
- `renderer/src/volleyscore_renderer/`: `project_package.py`, `overlay.py`/`composition.py` (entradas de las piezas, barra en movimiento, pantalla final) y pruebas.
- Depende de `portada-personalizable` (capa a pantalla completa, P4, y elementos de imagen de la portada).
- `docs/formato-proyecto.md`, `docs/documento-funcional.md`, `docs/guia-de-uso.md`, `docs/problemas-frecuentes.md` y capturas.
