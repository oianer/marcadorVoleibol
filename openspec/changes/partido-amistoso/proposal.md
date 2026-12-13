# Proposal

## Why

En los amistosos y en los entrenamientos con partido no se juega al mejor de 3 ni de 5: se juegan los sets que dé tiempo, a veces se corta un set antes de llegar a 25 y el partido termina cuando lo deciden los equipos, aunque vayan empatados en sets. Hoy la aplicación solo admite «Mejor de 3» y «Mejor de 5»: cierra el partido sola al llegar a 2 o 3 sets, no deja cerrar un set que no esté ganado y no admite empates.

## What Changes

- **Formato «Amistoso»**, además de «Mejor de 3» y «Mejor de 5», en «Partido › Formato» del estudio y en el formulario de «Anotar un partido en directo».
- **Sin número de sets fijo**: en un amistoso todos los sets se proponen a 25 con 2 de diferencia (no hay set decisivo a 15, porque no se sabe cuál es el último). Con «otras reglas», se indica una regla común para todos los sets.
- **Cerrar el set en cualquier momento**: en un amistoso, «Finalizar set» (estudio) y «Cerrar set» (anotar) están disponibles con cualquier marcador (salvo 0-0), aunque nadie haya llegado al objetivo, por ejemplo porque se acaba el tiempo. Si va empatado, el set se cierra en empate, sin sumar a ningún equipo. Si un equipo llega al objetivo con la diferencia, se ofrece cerrarlo como hoy.
- **«¿Partido terminado?»**: al cerrar un set de un amistoso se pregunta, con «Sí» y «No». «No» deja el descanso y el siguiente set como hoy; «Sí» termina el partido. En el descanso entre sets hay además «Terminar partido», por si se contestó «No» por error.
- **Empate**: un amistoso puede terminar empatado en sets (por ejemplo, 2-2). La ventana de fin, el resumen, la imagen compartida, «Seguir», el marcador del vídeo y el letrero «FIN DEL PARTIDO» lo admiten: sin ganador, con los colores generales.
- **Deshacer** el fin del partido vuelve al descanso entre sets.
- El estado inicial de «Sets» admite cualquier número de set y de sets ganados en un amistoso.
- Nuevo evento «Fin del partido» en la cronología del estudio, editable y eliminable como los demás.
- **Versión 4 del paquete solo para los amistosos**, porque las versiones anteriores no entienden el formato ni el nuevo evento. Los partidos al mejor de 3 o de 5 se siguen guardando con la versión 3, de modo que un `.exe` anterior los abre; y la aplicación nueva abre todos los proyectos antiguos sin cambios.

Fuera de esta propuesta: límites de tiempo por set, sets a un número de puntos distinto en cada set de un amistoso y estadísticas comparadas entre amistosos y partidos oficiales.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `volleyball-rules`: formato amistoso, reglas de sus sets, cierre manual, fin del partido decidido por la persona y empate.
- `scoring-and-events`: «Finalizar set» en un amistoso, pregunta de fin del partido y evento «Fin del partido».
- `live-scoring`: «Amistoso» al empezar, «Cerrar set» en cualquier momento, pregunta, «Terminar partido» en el descanso y empate en la ventana de fin, el resumen y la imagen.
- `live-sharing`: «Seguir» muestra el amistoso y el empate.
- `scoreboard-designer`: marcador y letrero de fin del partido en un amistoso y con empate.
- `project-import-export`: versión 4 del paquete e importación de amistosos anotados en la web.

## Impact

- `web/src/domain/`: `project.ts` (tipo del formato y evento `match_end`), `volleyball-rules.ts`, `match-state.ts`, `live-match.ts`, `live-summary.ts`, `live-cloud.ts`, `create-project.ts`, `package-format.ts`, `scoreboard-svg.ts` (fin del partido sin ganador) y la imagen compartida.
- `web/src/import/` (`project-parser.ts`, `migrations.ts`) y `web/src/server/` (validación del partido en directo); `api/_lib/server.mjs` se regenera.
- `web/src/app/`: `match-view.ts`, `sets-view.ts`, `scoreboard-view.ts`, `timeline-view.ts`, `live-start-view.ts`, `live-view.ts`, `follow-view.ts`; `web/src/components/`: `match-end.ts`, `live-settings.ts`, `describe-event.ts`, `match-stats-screen.ts`.
- `renderer/src/volleyscore_renderer/project_package.py`: `SCHEMA_VERSION = 4`. El renderer no interpreta las reglas.
- Una versión anterior del `.exe` o de la web rechaza solo los amistosos (versión 4), con el aviso de «versión posterior». Quien siga un amistoso con una versión de la web en caché verá el partido tras recargar.
- Documentación: `docs/documento-funcional.md`, `docs/guia-de-uso.md` y capturas del estudio (`exe-04`, `exe-10`, `exe-16`) y de anotar y seguir (`web-03`, `web-09`, `web-14`, `web-16`).
