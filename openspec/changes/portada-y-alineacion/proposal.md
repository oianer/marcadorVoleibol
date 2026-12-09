# Proposal

## Why

El vídeo empieza directamente en la grabación: no dice qué partido es, cuándo ni dónde se jugó, ni quién juega.

## What Changes

- **Portada** opcional: escudos grandes, nombres de los equipos, nombre del partido, competición, categoría, fecha, hora, lugar y una línea de texto libre. Solo sale lo que esté relleno.
- **Alineación** opcional: lista por equipo con dorsal, nombre y marca de líbero.
- Ambas se muestran a pantalla completa **antes** de la grabación, sin taparla. Los tiempos anotados y el reproductor siguen refiriéndose al vídeo original.
- Se preparan en la aplicación de escritorio: la presentación en «Partido» y las jugadoras en «Equipos», sin secciones nuevas.
- Con presentación, el MP4 dura más y su audio se recodifica.
- **BREAKING**: el proyecto y su ZIP pasan a la versión de esquema 3. La web congelada no abre esos ZIP.

Es posterior a la v1.0.0 y parte de las especificaciones de `volleyscore-v1`, `marcador-tiempos-muertos-y-posicion` y `aplicacion-de-escritorio`, ya archivadas.

Fuera de alcance: animaciones y transiciones, música, fotos de jugadoras, dibujo del campo, presentación al final del vídeo o superpuesta a él, verla en el reproductor y cambiar la web publicada.

## Capabilities

### New Capabilities

- `match-presentation`: datos, contenido, duración y vista previa de la portada y la alineación.

### Modified Capabilities

- `video-composition`: duración y audio del MP4 cuando hay presentación.
- `project-import-export`: versión de esquema 3.

## Impact

- **Interfaz** (`web/`, incluida en el ejecutable): datos del partido y de las jugadoras, dos dibujos SVG nuevos, vista previa, migración y paquete interno.
- **Motor** (`renderer/`): anteponer las pantallas al vídeo y silencio al audio. Es el cambio con más riesgo: afecta a la composición y a la precisión de los tiempos.
- **Privacidad**: los nombres de las jugadoras se guardan en el proyecto del disco y en su copia en ZIP, y quedan visibles en el vídeo que se comparta. No salen del equipo hasta que se comparte el vídeo o el ZIP.
- **Web publicada**: no cambia. Sus ZIP de esquema 2 siguen importándose, sin presentación.
