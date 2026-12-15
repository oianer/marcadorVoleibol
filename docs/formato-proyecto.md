# Formato del proyecto

Versión de esquema: **4**, que solo usan los amistosos: lo demás se escribe con la **3**, porque su contenido es el mismo, y así lo siguen abriendo las versiones anteriores de la aplicación. La definición exacta son los tipos de [`project.ts`](../web/src/domain/project.ts) y [`package-format.ts`](../web/src/domain/package-format.ts); aquí se explica su significado.

## Convenciones

- **Tiempos de vídeo** (`...Ms`): enteros en milisegundos desde el inicio del vídeo.
- **Fechas de registro** (`...At`): ISO 8601 en UTC. La del partido es `AAAA-MM-DD`.
- **Equipos**: `A` y `B`. Un marcador es `{ "A": 10, "B": 8 }`.
- **Textos opcionales**: cadena vacía. **Otros valores opcionales**: `null`.
- **Colores**: `#rrggbb`.
- **Medidas del diseño**: unidades en las que el lado corto del vídeo mide 1080. La posición, en cambio, va en porcentaje del vídeo.

## En el disco

La aplicación de Windows guarda cada proyecto en `%LOCALAPPDATA%\VolleyScore\projects\<id>.json`: `schema_version`, `project` (como `project.json` del ZIP), `scoreboard` (como `design/scoreboard.json`) y `logos` (los PNG en base64, por el nombre que tienen en el ZIP). Los atajos y lo elegido para el vídeo de cada proyecto (`videos`: ruta, carpeta de destino y calidad) están aparte, en `settings.json`, y no viajan en el ZIP.

## Proyecto

| Campo | Contenido |
|---|---|
| `id` | Identificador único (UUID) |
| `createdAt`, `updatedAt` | Creación y última modificación |
| `match` | Nombre (obligatorio), fecha, competición, categoría, hora (`time`, `HH:MM`), lugar (`venue`), una línea libre para la portada (`note`) y `videoDurationMs` o `null` |
| `teams` | Equipos `A` y `B`: nombre, abreviatura, nombre corto, colores, escudo o `null` y alineación (`players`) |
| `rules` | `bestOf` (3, 5 o `friendly`, amistoso) y `sets`: objetivo, diferencia y máximo de tiempos muertos por equipo (`maxTimeouts`, de 0 a 5) propuestos para cada set; en un amistoso, una sola regla, común a todos |
| `initialState` | Desde dónde empieza el proyecto |
| `events` | Lista ordenada de eventos |
| `overlay` | Cuándo aparece el marcador (`start`: `video_start` o `first_set_start`) y cuándo desaparece (`endMs`; `null`, al final) |
| `designs` | Diseños guardados; al menos uno |
| `activeDesignId` | El diseño que se usa |
| `presentation` | Pantallas antes de la grabación: `cover` (portada) y `lineup` (alineación), cada una con `enabled` y `durationMs` |
| `liveSource` | Opcional. Si se importó de un partido anotado en directo: su código de lectura (`code`) y el set importado (`setNumber`; `null`, el partido entero). Sirve para preguntar si reemplazar al importarlo de nuevo |

### Estado inicial

`setNumber`, `score`, `serving` y `timeouts` (tiempos muertos ya pedidos por cada equipo, hasta `maxTimeouts`) describen el primer set del proyecto. `previousSets` son los sets ya jugados, de una de estas formas:

- `{ "kind": "results", "results": [{ "A": 25, "B": 20 }] }`: con sus resultados. Los sets ganados se deducen.
- `{ "kind": "won", "won": { "A": 1, "B": 1 } }`: set aislado, solo cuántos ganó cada equipo.

El estado inicial y `rules.sets` son lo que se **propone** al empezar un set. Una vez empezado, manda su evento `set_start`.

### Presentación

Las dos pantallas están desactivadas por defecto; duran de 3000 a 30 000 ms, 8000 la portada y 10 000 la alineación si no se cambia. La portada va primero.

- `players`: hasta 14 por equipo, `{ "number": 7, "name": "Ane", "libero": false, "captain": true }`, en el orden en que se muestran. El dorsal va del 0 al 99 y no se repite en el equipo; el nombre puede estar vacío. `captain` marca la capitanía, como mucho una por equipo; si falta, es `false`.
- La portada muestra escudos y nombres de los equipos y, de los demás datos del partido, solo los rellenos.
- La alineación muestra una columna por equipo con alineación; si ninguno tiene, no se incluye en el vídeo.

### Eventos

El orden de la lista determina el marcador; el tiempo, cuándo se ve. El marcador nunca se guarda: se calcula.

Todos tienen `id`, `type`, `videoTimeMs` (`null` si está pendiente), `recordedAt` y `payload`.

| `type` | `team` | `payload` | Efecto |
|---|---|---|---|
| `set_start` | — | `setNumber`, `score`, `serving`, `timeouts`, `targetPoints`, `minLead`, `maxTimeouts` | Empieza un set |
| `point` | Quien anota | `{}` | Suma un punto y le da el saque |
| `timeout` | Quien lo pide | `{}` | Suma un tiempo muerto, si hay un set en juego y al equipo le quedan; si no, no tiene efecto |
| `serve_change` | Quien pasa a sacar | `{}` | Cambia el saque |
| `score_correction` | — | `score` | Fija el marcador, en valor absoluto |
| `set_end` | — | `{}` | Cierra el set. El ganador se deduce; si el set no está ganado, no tiene efecto. En un amistoso cierra el set con cualquier marcador salvo 0-0: lo gana quien va por delante y, con empate, nadie, pero cuenta como jugado |
| `match_end` | — | `{}` | Solo en un amistoso y entre sets: termina el partido. Lo gana quien tiene más sets; con los mismos, empate. En otro formato o con un set en juego no tiene efecto |

```json
{
  "id": "0b0f3c1e-6a0e-4a55-9d0e-0d6f3f0e8a11",
  "type": "point",
  "team": "B",
  "videoTimeMs": 18500,
  "recordedAt": "2026-12-07T18:30:00.000Z",
  "payload": {}
}
```

### Diseños

- `nameStyle`: qué se muestra de cada equipo, `full` (nombre), `short` (nombre corto) o `abbreviation` (abreviatura). Si está vacío, el nombre.
- `visible`: qué elementos se ven. `timeouts` son las marcas de tiempos muertos y `timeoutNotice`, su letrero. `previousSets` es el resultado de los sets anteriores; es opcional y, si falta, no se ven.
- `finish`: acabado del marcador, `flat` (plano) o `broadcast` (televisivo: brillo, filete y nombres en mayúsculas). Es opcional y, si falta, es `flat`, así que el marcador de un proyecto anterior se dibuja igual que antes. Una versión que no lo conozca lo ignora y dibuja el marcador plano.
- `position`: junto a qué bordes se coloca (`anchor`) y a qué distancia de ellos, de 0 a 100, en porcentaje del ancho (`offsetX`) y del alto (`offsetY`) del vídeo. Centrado, la distancia no cuenta. El marcador nunca se sale: si hace falta, se queda pegado al borde contrario.
- `scale`: 1 es el tamaño normal. Si el marcador no cabe en el vídeo, se reduce.

## En el navegador

Base de datos IndexedDB `volleyscore`, almacén `projects`, con un registro por proyecto. Los escudos se guardan dentro, como bytes PNG. Su versión es la del esquema: al subir, los proyectos guardados pasan una vez por las mismas migraciones que los paquetes.

## En el paquete ZIP

| Archivo | Tipo | Contenido |
|---|---|---|
| `project.json` | `ProjectFile` | El proyecto sin `designs`; el escudo es `{ file, width, height }` |
| `design/scoreboard.json` | `ScoreboardFile` | `designs` |
| `assets/team_a_logo.png`, `assets/team_b_logo.png` | PNG | Escudos, si los hay |
| `overlay/timeline.json` | `TimelineFile` | Derivado: qué imagen se ve desde cada milisegundo |
| `overlay/frames/0001.svg`… | SVG | Derivado: una imagen por estado distinto |
| `overlay/intro/0001.svg`… | SVG | Derivado: una imagen por pantalla de la presentación, de 1920 × 1080 |
| `metadata/version.json` | `VersionFile` | `schema_version`, aplicación, versión y fecha |

`project.json` y `design/scoreboard.json` son la fuente de verdad. `overlay/` se genera a partir de ellos y es lo que usa el renderer, sin aplicar reglas de voleibol:

- `renderable` y `problems`: si el paquete sirve para generar vídeo y, si no, por qué, en frases para el usuario. No sirve si no hay eventos, si alguno tiene el tiempo ausente, negativo o anterior al del evento previo, o si el marcador no llega a verse. Entonces `states` está vacío y no hay imágenes.
- `states`: lista de `{ fromMs, frame }` en orden de tiempo estricto: de los eventos simultáneos solo queda el último. No todos los estados vienen de un evento: el letrero de un tiempo muerto termina a los 30 segundos, o antes con un punto o con el inicio o el final de un set. Antes del primero no se ve el marcador. Un estado puede repetir una imagen anterior, pero no la del inmediatamente anterior. Puede haber tiempos posteriores al final del vídeo.
- `endMs`: cuándo desaparece; `null`, al final del vídeo.
- `size`, en unidades de diseño, `position` y `scale`: tamaño y colocación, como en el diseño. Todas las imágenes miden igual: si el diseño muestra el letrero de tiempo muerto, `size` incluye su franja, transparente cuando no se ve; y si muestra los sets anteriores, el sitio de todos los que llegan a verse.
- `intro`: la presentación, `{ background, screens: [{ frame, durationMs }] }`, con las pantallas en orden; sin ninguna si no hay presentación o si el paquete no sirve para generar vídeo. El motor encaja cada pantalla en el vídeo conservando sus proporciones y rellena el resto con `background`. La grabación empieza tras la suma de las duraciones, pero los tiempos de `states` y `endMs` siguen siendo los del vídeo original.
- `sources`: SHA-256 de los dos archivos de origen, para detectar paquetes editados a mano.

```json
{
  "renderable": true,
  "problems": [],
  "size": { "width": 250, "height": 152 },
  "position": { "anchor": "bottom-right", "offsetX": 2.5, "offsetY": 5 },
  "scale": 1.25,
  "states": [
    { "fromMs": 2000, "frame": "overlay/frames/0001.svg" },
    { "fromMs": 18500, "frame": "overlay/frames/0002.svg" }
  ],
  "endMs": null,
  "intro": {
    "background": "#0f172a",
    "screens": [
      { "frame": "overlay/intro/0001.svg", "durationMs": 8000 },
      { "frame": "overlay/intro/0002.svg", "durationMs": 10000 }
    ]
  },
  "sources": { "project.json": "9f86d0…", "design/scoreboard.json": "60303a…" }
}
```

Los archivos JSON están en UTF-8. Los nombres del ZIP son ASCII, y no se usan ZIP64 ni cifrado.

### Al importar en la web

- Se lee primero `metadata/version.json`. Una versión posterior a la conocida se rechaza; las anteriores pasan por las migraciones de [`migrations.ts`](../web/src/import/migrations.ts), igual que los proyectos guardados en el disco al abrirlos. Las versiones 1 y 2 quedan sin datos de la presentación y con ella desactivada; de la 3 a la 4 no cambia nada.
- La web publicada se quedó en la versión 2: no abre paquetes de la 3.
- Un amistoso exportado (versión 4) no lo abre una aplicación anterior: avisa de que hace falta una más reciente.
- Solo se leen los archivos de origen y los escudos, que descomprimidos no pueden pasar de 50 MB. `overlay/` se ignora.
- Se valida todo antes de guardar. Se admite lo que la aplicación permite guardar, como eventos sin tiempo, y se descartan los campos desconocidos. Se rechazan los dorsales repetidos en un equipo, explicando cuál.

### Al generar el vídeo

- Solo se admiten las versiones 3 y 4: el renderer lee la línea de tiempo y no necesita entender el amistoso. No se extrae nada: los archivos necesarios se leen por su nombre y, descomprimidos, no pueden pasar de 500 MB.
- Se rechaza si no es apto para vídeo o si las huellas de `sources` no coinciden.
- Las imágenes, también las de la presentación, solo pueden usar los elementos y atributos que dibuja la web, medir lo que indica `size` e incrustar PNG de hasta 1024 píxeles de lado. Si el dibujo del marcador empieza a usar otros, hay que añadirlos en [`safe_svg.py`](../renderer/src/volleyscore_renderer/safe_svg.py).

## Paquetes de prueba

Los de `fixtures/` son el contrato entre las dos aplicaciones: las pruebas web comprueban que se generan con el mismo contenido y las del renderer los leen. Se regeneran con `npm run fixtures`, en `web/`, salvo `match-v1.zip` y `match-web.zip`.

| Archivo | Contenido |
|---|---|
| `match.zip` | Apto para vídeo: escudos, dos diseños, todos los tipos de evento, simultáneos, imágenes repetidas y final en 55 s |
| `match-v1.zip` | El anterior, exportado con el esquema 1, para probar la migración |
| `incomplete.zip` | No apto: un tiempo pendiente, uno negativo y uno desordenado; sin escudos |
| `last-set.zip` | Apto para vídeo: el último set, con tiempos muertos, sets anteriores, fin del partido y el marcador apilado y arrastrado |
| `friendly.zip` | Amistoso, con la versión 4: empieza en el set 3 tras uno ganado y otro empatado, el set 3 se corta 15-19 y el partido termina en empate en ese mismo momento, con el letrero en los colores generales |
| `presentation.zip` | `match.zip` con todos los datos de la portada, alineaciones de 14 y 3 deportistas con líberos, y portada y alineación de 3 y 4 s |
| `match-web.zip` | Exportado por la web publicada, con el esquema 2; no se regenera |
| `placement.json` | Casos de colocación del marcador |
