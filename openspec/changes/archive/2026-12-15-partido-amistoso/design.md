# Design

## Context

- `MatchRules` tiene `bestOf: 3 | 5` y `sets`, con `bestOf` reglas; el último set es el decisivo a 15 (`defaultSetRules`). `matchWinner` y `nextSetNumber` (`volleyball-rules.ts`) deciden el fin del partido por mayoría, y `match-state.ts` ignora un `set_end` sin ganador (`set_end_without_winner`).
- El estudio registra `set_end` con «Finalizar set», que solo se ve con el set ganado (`scoreboard-view.ts`). En anotar, `closeSet` (`live-match.ts`) se ofrece al ganar el set y el partido pasa a `finished` al llegar a la mayoría.
- El partido en directo guarda `bestOf` arriba y en `rules` (D1 de un cambio anterior, para lectores antiguos) y el servidor (`web/src/server`, empaquetado en `api/_lib/server.mjs`) valida el formato.
- El paquete del estudio está en la versión 3; el renderer rechaza cualquier otra.

Motivación y alcance: ver `proposal.md`.

## Goals / Non-Goals

**Goals:**
- Un único sitio donde se decide si un partido ha terminado y quién gana: el dominio, compartido por el estudio, anotar, seguir, el servidor y el marcador del vídeo.
- Los partidos al mejor de 3 y de 5 se comportan exactamente igual que hoy.

**Non-Goals:**
- Reglas distintas para cada set de un amistoso.
- Límites de tiempo, sets a tiempo o «golden set».
- Que una versión anterior abra un amistoso.

## Decisions

### D1. El formato en los datos

`BestOf` pasa a `3 | 5 | 'friendly'` (se mantiene el nombre del campo para no reescribir los lectores). En un amistoso, `rules.sets` tiene un único elemento, la regla común, y `setRules(rules, n)` la devuelve para cualquier `n`. `setsToWin` y `matchWinner` por mayoría solo se usan con 3 y 5; para el amistoso, el fin lo marca el evento de D3. El partido en directo guarda `bestOf: 'friendly'` arriba y en `rules`, como los demás.

### D2. Cerrar un set de un amistoso

En un amistoso, un `set_end` es válido con al menos un punto anotado en el set (si no, se ignora con el motivo `set_end_empty`): gana el set quien va por delante y, con empate, el set se cierra sin ganador (`winner: null`), por ejemplo porque se acaba el tiempo. Un set empatado no suma a `setsWon`, pero sí cuenta como jugado: el número del siguiente set sale de los sets cerrados, no de la suma de sets ganados (hace falta un contador `setsPlayed` en el estado, o derivarlo de los resultados). En 3 y 5 no cambia nada: sigue haciendo falta el set ganado. El botón se muestra con cualquier marcador salvo 0-0; con empate, la confirmación dice «Se cerrará en empate, sin ganador».

En anotar, `closeSet` acepta lo mismo en un amistoso. El botón «Cerrar set» de la cabecera (junto a «Deshacer») solo aparece en amistosos y pide confirmación con el marcador («¿Cerrar el set 18-15?»), porque se pulsa sin que el set esté ganado. Al llegar al objetivo con la diferencia se ofrece cerrarlo como hoy.

### D3. Fin del partido decidido por la persona

Evento nuevo `match_end`, sin datos, válido solo en un amistoso y entre sets (tras un `set_end` y antes del siguiente inicio de set). Tras él, el partido está terminado: no se suman puntos ni empiezan sets, como al ganar uno oficial. Ganador: quien tenga más sets; con los mismos, empate (`winner: null`).

- Tras cerrar un set de un amistoso, se pregunta «¿Partido terminado?» con «No» (por defecto) y «Sí». «Sí» registra `match_end` con el mismo momento del vídeo que el `set_end`.
- En el descanso, «Terminar partido» registra `match_end` tras confirmar.
- «Deshacer» quita el `match_end` y vuelve al descanso. En la cronología del estudio se ve como «Fin del partido» y se puede eliminar o mover; si queda en un sitio no válido, se señala y no cuenta, como los demás eventos.
- En 3 y 5, `match_end` se ignora con un motivo («Este formato termina solo al ganar los sets necesarios»), para que un paquete manipulado no cambie el resultado.

### D4. Empate y sin ganador

`matchWinner` puede devolver `null` con el partido terminado. Cada vista que hoy pone primero al ganador lo trata así:
- Sets empatados: en los parciales se escriben igual («20-20»); en el marcador del vídeo, sin recuadro de ganador y los dos números atenuados; en las estadísticas no cuentan como ganados por nadie.
- Ventana de fin, resumen e imagen: con empate, el local primero, los dos recuadros con sus colores y el título «Empate» en lugar de «Gana …».
- Marcador del vídeo: desde `match_end`, el marcador de partido terminado. El letrero «FIN DEL PARTIDO» usa los colores del ganador o, con empate, los generales del diseño.
- «Seguir» y la lista de partidos anteriores: «Empate 2-2».

### D5. Estudio

- «Partido › Formato»: tercer segmento «Amistoso». Pasar de amistoso a 3 o 5 se valida como hoy (`validateInitialState`); de 3 o 5 a amistoso siempre se puede, y se conserva la regla del primer set como común.
- «Sets»: el texto de las reglas dice «Amistoso: sets a 25 con 2 de diferencia; el partido termina cuando se indique». «Este partido usa otras reglas» despliega una sola fila «Todos los sets». El estado inicial admite cualquier número de set (de 1 a 99) y cualquier combinación de sets ganados que sume como mucho uno menos (la diferencia son sets empatados); los resultados de los sets anteriores admiten empates.

### D6. Versión 4 del paquete, solo cuando hace falta

`SCHEMA_VERSION = 4` en la web y en el renderer, en el mismo PR. La aplicación nueva lee las versiones 1 a 4, como hasta ahora con las anteriores; la migración de 3 a 4 no cambia nada.

Al exportar, el paquete lleva la versión **3** si el proyecto no es un amistoso (ni tiene `match_end`), porque su contenido es idéntico al de la versión 3; así un `.exe` anterior lo sigue abriendo. Solo los amistosos se exportan con la versión 4. Lo mismo para el paquete que la web prepara para el renderer: este acepta la 3 y la 4. El renderer solo lee la línea de tiempo y no necesita entender el formato.

## Risks / Trade-offs

- [Un amistoso exportado no se abre con un `.exe` anterior] → es inevitable: esa versión no sabe qué es un amistoso. Avisa de que hace falta una versión más reciente; los partidos al mejor de 3 o de 5 no se ven afectados (D6).
- [Seguidores con la web antigua en caché] → `bestOf: 'friendly'` les fallaría al validar; la web se actualiza sola al recargar. Se documenta en problemas frecuentes.
- [Cerrar un set sin querer] → confirmación con el marcador y «Deshacer».
- [Sets sin ganador en código que da por hecho que siempre lo hay (parciales, estadísticas, imagen, «Seguir», marcador del vídeo)] → `winner: null` explícito en el tipo, para que TypeScript señale cada sitio; pruebas con un set empatado en cada vista.
- [Más estados en la lógica compartida por cinco pantallas] → pruebas del dominio para 3, 5 y amistoso (fin, empate, deshacer, eventos fuera de sitio) antes de tocar ninguna pantalla.
