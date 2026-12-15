# Proposal

## Why

En muchos torneos se juegan siempre todos los sets, por ejemplo tres, aunque un equipo gane los dos primeros: cuenta la diferencia de sets o de puntos, o simplemente se pagan las pistas por tiempo. Hoy, al mejor de 3, el partido termina al ganar dos sets y no deja anotar el tercero; el amistoso sí deja, pero entonces no hay ganador hasta que alguien lo indica y no hay set decisivo, así que no representa un partido oficial.

## What Changes

- **Opción «Jugar todos los sets»** para los partidos al mejor de 3 y al mejor de 5: en el estudio, en la pantalla «Sets», junto a las reglas; en anotar, al crear el partido y en sus ajustes. Desactivada por defecto. No existe en los amistosos.
- **Ganador antes del final**: con la opción activada, cuando un equipo gana los sets necesarios (2 de 3, 3 de 5) pasa a figurar como **ganador del partido**, pero el partido **no termina**: se siguen ofreciendo sets hasta jugar todos.
- **Fin del partido**: el partido termina al cerrar el último set (el 3.º o el 5.º). Ahí aparecen la ventana de fin, el resumen, el marcador de partido terminado y el letrero «FIN DEL PARTIDO» en el vídeo.
- **Resultado**: se cuentan todos los sets jugados (3-0, 2-1, 4-1…). El ganador es el que llegó antes a la mayoría, que siempre es el que más sets tiene al final.
- **Dónde se ve el ganador antes del fin**: en anotar (una línea «Ganador: Ibaiondo · queda el set 3» y en la pregunta de cerrar set), en el panel del estudio, en «Seguir» y en «Partidos anteriores». El marcador del vídeo no muestra nada especial hasta el último set: sigue como en cualquier set.
- **Reglas de los sets**: las mismas que hoy; el último set sigue proponiéndose a 15, modificable.
- **Cambiar la opción a mitad**: activarla se puede mientras el partido no haya terminado; desactivarla, solo mientras ningún equipo haya ganado los sets necesarios.
- El paquete del proyecto lleva una versión nueva solo si la opción está activada; el servidor de anotar en directo acepta el nuevo dato.

## Capabilities

### New Capabilities

_(ninguna)_

### Modified Capabilities

- `volleyball-rules`: el formato admite jugar todos los sets; se separan «hay ganador» y «el partido ha terminado».
- `live-scoring`: opción al crear y en los ajustes; ganador visible y descanso tras el set que lo decide; fin al cerrar el último set.
- `live-sharing`: «Seguir» muestra el ganador con sets por jugar.
- `scoreboard-designer`: el marcador de partido terminado empieza al acabar el último set cuando se juegan todos.

## Impact

- `web/src/domain/`: `project.ts` (`MatchRules.playAllSets`), `volleyball-rules.ts` (`matchWinner` frente a `matchFinished`, `validateInitialState`), `match-state.ts`, `live-match.ts`, `match-end.ts`, `match-stats.ts`, `live-summary.ts`, `match-share.ts`, `timeline.ts`; `package-format.ts` (versión).
- `web/src/app/`: `sets-view.ts`, `scoreboard-view.ts`, `live-start-view.ts`, `live-view.ts`, `follow-view.ts`, `disputed-view.ts`; `components/live-settings.ts`, `match-end.ts`.
- `web/src/server` (validación del formato en la nube) y su empaquetado en `api/_lib/server.mjs`.
- Renderer: solo aceptar la versión nueva del paquete (lee la línea de tiempo ya calculada).
- `docs/documento-funcional.md`, `docs/guia-de-uso.md`, `docs/problemas-frecuentes.md` (seguidores con la web antigua) y capturas de «Sets» y de anotar.
