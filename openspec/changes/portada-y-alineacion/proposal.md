# Proposal

## Why

El vídeo empieza directamente en la grabación: no dice qué partido es, cuándo ni dónde se jugó, ni quién juega.

## What Changes

- **Portada** opcional: escudos grandes, nombres de los equipos, nombre del partido, competición, categoría, fecha, hora, lugar y una línea de texto libre. Solo sale lo que esté relleno.
- **Alineación** opcional: lista por equipo con dorsal, nombre y marca de líbero.
- Ambas se muestran a pantalla completa **antes** del vídeo, sin tapar la grabación. Los tiempos anotados siguen refiriéndose al vídeo original.
- Con presentación, el MP4 dura más y su audio se recodifica.
- **BREAKING**: el paquete pasa a la versión de esquema 3.

Es posterior a la v1.0.0 y a `marcador-tiempos-muertos-y-posicion`.

Fuera de alcance: animaciones y transiciones, música, fotos de jugadoras, dibujo del campo, presentación al final del vídeo o superpuesta a él, e incluirla en el MOV transparente.

## Capabilities

### New Capabilities

- `match-presentation`: datos, contenido, duración y vista previa de la portada y la alineación.

### Modified Capabilities

Están definidas en cambios aún sin archivar.

- `video-composition`: duración y audio del MP4 cuando hay presentación.
- `project-import-export`: versión de esquema 3.

## Impact

- **Web**: datos del partido y de las jugadoras, dos dibujos SVG nuevos, una sección de presentación, exportación e importación.
- **Renderer**: anteponer las pantallas al vídeo y silencio al audio. Es el cambio con más riesgo: afecta a la composición y a la precisión de los tiempos.
- **Privacidad**: los nombres de las jugadoras se guardan en el navegador y en el ZIP, y quedan visibles en el vídeo que se comparta.
