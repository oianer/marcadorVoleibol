# Formato del proyecto

Versión de esquema: **1**. La definición exacta son los tipos de [`project.ts`](../web/src/domain/project.ts) y [`package-format.ts`](../web/src/domain/package-format.ts); aquí se explica su significado.

## Convenciones

- **Tiempos de vídeo** (`...Ms`): enteros en milisegundos desde el inicio del vídeo.
- **Fechas de registro** (`...At`): ISO 8601 en UTC. La del partido es `AAAA-MM-DD`.
- **Equipos**: `A` y `B`. Un marcador es `{ "A": 10, "B": 8 }`.
- **Textos opcionales**: cadena vacía. **Otros valores opcionales**: `null`.
- **Colores**: `#rrggbb`.
- **Medidas del diseño**: unidades en las que el lado corto del vídeo mide 1080.

## Proyecto

| Campo | Contenido |
|---|---|
| `id` | Identificador único (UUID) |
| `createdAt`, `updatedAt` | Creación y última modificación |
| `match` | Nombre (obligatorio), fecha, competición, categoría y `videoDurationMs` o `null` |
| `teams` | Equipos `A` y `B`: nombre, abreviatura, nombre corto, colores y escudo o `null` |
| `rules` | `bestOf` (3 o 5) y `sets`: objetivo y diferencia propuestos para cada set |
| `initialState` | Desde dónde empieza el proyecto |
| `events` | Lista ordenada de eventos |
| `overlay` | Cuándo aparece el marcador (`start`: `video_start` o `first_set_start`) y cuándo desaparece (`endMs`; `null`, al final) |
| `designs` | Diseños guardados; al menos uno |
| `activeDesignId` | El diseño que se usa |

### Estado inicial

`setNumber`, `score` y `serving` describen el primer set del proyecto. `previousSets` son los sets ya jugados, de una de estas formas:

- `{ "kind": "results", "results": [{ "A": 25, "B": 20 }] }`: con sus resultados. Los sets ganados se deducen.
- `{ "kind": "won", "won": { "A": 1, "B": 1 } }`: set aislado, solo cuántos ganó cada equipo.

El estado inicial y `rules.sets` son lo que se **propone** al empezar un set. Una vez empezado, manda su evento `set_start`.

### Eventos

El orden de la lista determina el marcador; el tiempo, cuándo se ve. El marcador nunca se guarda: se calcula.

Todos tienen `id`, `type`, `videoTimeMs` (`null` si está pendiente), `recordedAt` y `payload`.

| `type` | `team` | `payload` | Efecto |
|---|---|---|---|
| `set_start` | — | `setNumber`, `score`, `serving`, `targetPoints`, `minLead` | Empieza un set |
| `point` | Quien anota | `{}` | Suma un punto y le da el saque |
| `serve_change` | Quien pasa a sacar | `{}` | Cambia el saque |
| `score_correction` | — | `score` | Fija el marcador, en valor absoluto |
| `set_end` | — | `{}` | Cierra el set. El ganador se deduce; si el set no está ganado, no tiene efecto |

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

## En el navegador

Base de datos IndexedDB `volleyscore`, almacén `projects`, con un registro por proyecto. Los escudos se guardan dentro, como bytes PNG.

## En el paquete ZIP

| Archivo | Tipo | Contenido |
|---|---|---|
| `project.json` | `ProjectFile` | El proyecto sin `designs`; el escudo es `{ file, width, height }` |
| `design/scoreboard.json` | `ScoreboardFile` | `designs` |
| `assets/team_a_logo.png`, `assets/team_b_logo.png` | PNG | Escudos, si los hay |
| `overlay/timeline.json` | `TimelineFile` | Derivado: qué imagen se ve desde cada milisegundo |
| `overlay/frames/0001.svg`… | SVG | Derivado: una imagen por estado distinto |
| `metadata/version.json` | `VersionFile` | `schema_version`, aplicación, versión y fecha |

`project.json` y `design/scoreboard.json` son la fuente de verdad. `overlay/` se genera a partir de ellos y es lo que usa el renderer, sin aplicar reglas de voleibol:

- `renderable` y `problems`: si el paquete sirve para generar vídeo y, si no, por qué.
- `states`: lista de `{ fromMs, frame }` en orden de tiempo. Antes del primero no se ve el marcador.
- `endMs`: cuándo desaparece; `null`, al final del vídeo.
- `size`, `position` y `scale`: tamaño y colocación, en unidades de diseño.
- `sources`: SHA-256 de los dos archivos de origen, para detectar paquetes editados a mano.
