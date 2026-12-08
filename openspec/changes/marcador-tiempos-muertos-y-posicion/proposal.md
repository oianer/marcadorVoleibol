# Proposal

## Why

Antes de publicar la v1.0.0 faltan cosas para que el marcador refleje el partido y encaje en cada grabación: los tiempos muertos, colocarlo con libertad y que, apilado, se pueda elegir qué nombre muestra cada equipo. Además, anotar leyendo los tiempos en otro reproductor es incómodo: al probarlo, un set entero quedó sin tiempos.

## What Changes

- **Tiempos muertos**: se anotan con su tiempo de vídeo, como los puntos. El máximo por equipo se configura en las reglas de cada set (2 por defecto).
- El marcador muestra una marca por cada tiempo muerto disponible, que se enciende al pedirlo, y un letrero «TIEMPO MUERTO» durante 30 segundos, o hasta el siguiente punto si llega antes. Ambas cosas se pueden ocultar.
- **Posición**: las distancias a los bordes pasan a indicarse en porcentaje del vídeo, y el marcador se puede arrastrar en la vista previa. Mover el marcador ya no cambia su tamaño.
- **Marcador apilado**: el formato «Compacto», que ya pone un equipo encima del otro, pasa a llamarse «Apilado». En cada diseño se elige si se muestra el nombre completo, el nombre corto o la abreviatura.
- **Reproductor**: la web abre el vídeo del equipo, sin subirlo, y toma de él los tiempos. Muestra el marcador encima, permite completar los tiempos que falten, ir al momento de un evento y colocar el marcador sobre un fotograma. Deja sin efecto la exclusión de `volleyscore-v1` de reproducir vídeo en la web.
- **BREAKING**: el paquete pasa a la versión de esquema 2. La web migra los proyectos guardados y los ZIP de la versión 1; el renderer pide volver a exportarlos. No hay ninguna versión del renderer publicada.

Fuera de alcance: tiempos muertos técnicos, cambios de jugadores, cuenta atrás en el letrero, duración configurable del letrero, recortar o editar el vídeo y recordar el archivo entre sesiones.

## Capabilities

### New Capabilities

- `video-playback`: abrir el vídeo en la web, controlarlo, ver el marcador encima, completar tiempos e ir a un evento.

### Modified Capabilities

Están definidas en el cambio `volleyscore-v1`, aún sin archivar.

- `volleyball-rules`: máximo de tiempos muertos por set y cuándo se pueden pedir.
- `scoring-and-events`: nuevo evento, botones y atajos.
- `scoreboard-designer`: marcas y letrero, nombre que se muestra, formato apilado, posición en porcentaje con arrastre y vista previa sobre el vídeo.
- `event-timeline`: el vídeo abierto como origen de los tiempos.
- `team-management`: qué nombre usa el marcador.
- `project-import-export`: versión de esquema 2.

## Impact

- **Web**: modelo, reglas, línea temporal, dibujo SVG, colocación, panel, cronología, diseñador, importación y almacenamiento.
- **Renderer**: solo la versión de esquema y la colocación. No conoce los tiempos muertos: recibe las imágenes ya dibujadas.
- **Contrato**: `fixtures/`, `docs/formato-proyecto.md` y las guías de uso.
- **Publicación**: la v1.0.0 espera a este cambio.
