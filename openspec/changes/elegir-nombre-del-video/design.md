# Design

## Context

`output_name` (`video_job.py`) forma `<partido> - marcador`. Si ese archivo existe, `prepare` lo devuelve en `existing` y la interfaz pregunta si se reemplaza. `_publish` (`render_job.py`) ya numera, desde ` (2)`, cuando el nombre aparece ocupado al terminar.

## Goals / Non-Goals

**Goals:** elegir el nombre del MP4 y no sobrescribir nunca.

**Non-Goals:** plantillas de nombre, elegir otra extensión o usar la ventana «Guardar como» de Windows.

## Decisions

### N1. Campo de texto en la sección «Vídeo»

Junto a la carpeta de destino, «Nombre del vídeo». Muestra el elegido o, si no hay, el del partido, con `.mp4` como texto fijo al lado. La carpeta se sigue eligiendo aparte. Se descarta «Guardar como»: pregunta por reemplazar, justo lo que se quiere evitar.

### N2. Solo se guarda lo que cambia

`VideoChoice` (`settings.json`) gana `name: string | null`. Es `null` si el campo está vacío o coincide con el nombre del partido, así que sigue sus cambios. Como el resto de `VideoChoice`, no va en el ZIP ni se copia al duplicar.

### N3. Python decide el nombre final

`prepare_video` recibe el nombre elegido, o `null`. Python quita un `.mp4` final, sustituye lo que Windows no admite y recorta a 100 caracteres, como ahora; si no queda nada, usa el del partido y, en último caso, `partido`.

Sin el sufijo ` - marcador`, un nombre reservado (`CON`, `PRN`, `AUX`, `NUL`, `COM1`-`COM9`, `LPT1`-`LPT9`, también seguido de un punto) llegaría al disco tal cual: se le antepone `_`.

### N4. Numerar al guardar

El número se decide al terminar, no al empezar: así vale también para lo que aparezca mientras tanto. Se prueba `nombre.mp4` y luego `nombre (1).mp4`, `(2)`… hasta el primero libre. Un nombre que ya acabe en ` (1)` no se interpreta: daría `nombre (1) (1).mp4`.

### N5. Quitar el reemplazo

Se eliminan `overwrite`, `existing`, `replaces_original` y el diálogo «Reemplazar»: si nunca se reemplaza, el original no corre peligro y no hace falta comprobarlo. El estado `done` devuelve en `name` el nombre con el que se ha guardado.

## Risks / Trade-offs

- **[Repetir la generación acumula vídeos grandes]** → Aceptado: es lo pedido. El aviso de espacio en disco se mantiene.
- **[El original se llama como el partido]** → El resultado sale como `nombre (1).mp4`; el original no se toca.

## Migration Plan

No hay datos que migrar: sin `name` guardado se usa el del partido. El delta modifica requisitos de `volleyscore-v1` y `aplicacion-de-escritorio`, así que este cambio se archiva después de ellos.
