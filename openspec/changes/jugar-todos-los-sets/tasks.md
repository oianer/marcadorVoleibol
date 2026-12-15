# Tasks

Cada grupo es una incidencia y un PR. Los grupos 2 y 3 dependen del 1 y son independientes entre sí. Todo PR que cambie algo visible actualiza `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`, con sus capturas.

## 1. [OPUS] Dominio, línea de tiempo, nube y paquete

- [ ] 1.1 `MatchRules.playAllSets` opcional (T1), documentado en `docs/formato-proyecto.md`; se elimina al pasar a amistoso
- [ ] 1.2 `matchWinner(setsWon, rules)`, `matchFinished` y `setsRemaining` (T2); sustituir cada uso de «terminado» en `match-state.ts`, `live-match.ts`, `match-end.ts`, `match-stats.ts`, `live-summary.ts`, `match-share.ts` y `timeline.ts`. Pruebas de 3, 5 y amistoso con y sin la opción: 3-0, 2-1, 3-0 + dos sets al mejor de 5, corrección que quita la mayoría, deshacer
- [ ] 1.3 Validaciones (T3): estado inicial con la opción, activar y desactivar a mitad, cambio de 5 a 3. Pruebas de los escenarios de `volleyball-rules`
- [ ] 1.4 Línea de tiempo: sin letrero ni marcador de partido terminado hasta el último set (escenarios de `scoreboard-designer`). Pruebas en `timeline.test.ts`
- [ ] 1.5 Servidor: aceptar `playAllSets` y rechazarlo con amistoso; reconstruir `api/_lib/server.mjs`; comprobar qué hace un cliente antiguo con el campo (T5). Pruebas del servidor
- [ ] 1.6 `packageVersion` con la opción y aceptar esa versión en el renderer; importar del directo un set de un partido con la opción. Pruebas de versión e importación; `pytest` y `ruff`
- [ ] 1.7 `npm test`, `npm run lint` y `npm run build` en `web/`

## 2. [SONNET] Estudio

- [ ] 2.1 «Sets»: casilla «Jugar todos los sets» en 3 y 5 y texto de las reglas (T4); errores de T3 al marcarla o desmarcarla. Pruebas de componentes
- [ ] 2.2 Panel del marcador: línea «Ganador: … · queda N sets» y siguiente set tras el que da el ganador; la vista previa del diseñador con el punto del último set muestra el letrero
- [ ] 2.3 Verificar a mano un proyecto al mejor de 3 con todos los sets 2-0 + set 3 y generar un vídeo corto en el `.exe` de desarrollo: sin letrero hasta el final del set 3
- [ ] 2.4 Documentación: la opción en `documento-funcional.md` y `guia-de-uso.md` (torneos a tres sets); captura de «Sets» con la casilla
- [ ] 2.5 `npm test`, `npm run lint` y `npm run build` en `web/`

## 3. [SONNET] Anotar, «Seguir» y «Partidos anteriores»

- [ ] 3.1 Casilla al crear el partido y en los ajustes, solo en 3 y 5, con los errores de T3. Pruebas de componentes
- [ ] 3.2 Pregunta de cierre «… gana el set y el partido.», descanso y siguiente set; línea del ganador; ventana de fin solo al cerrar el último; deshacer. Pruebas de los escenarios de `live-scoring`
- [ ] 3.3 «Seguir» con la línea del ganador y fin al último set; «Partidos anteriores» con «Continuar» hasta el final. Pruebas
- [ ] 3.4 Verificar a mano en el móvil un partido al mejor de 3 con todos los sets, siguiéndolo desde otro dispositivo, en vertical y horizontal
- [ ] 3.5 Documentación: anotar con todos los sets en `documento-funcional.md` y `guia-de-uso.md`; si aplica (T5), «Seguir no muestra bien el partido» en `problemas-frecuentes.md`; captura de anotar con la línea del ganador
- [ ] 3.6 `npm test`, `npm run lint` y `npm run build` en `web/`

## Workflow follow-up

- Publicar la web (incluye la API) tras fusionar el grupo 1, antes de que nadie cree partidos con la opción.
- Regenerar el `.exe` tras fusionar los grupos 2 y 3, y archivar el cambio.
