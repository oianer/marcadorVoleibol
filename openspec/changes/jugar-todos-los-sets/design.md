# Design

## Context

- `MatchRules = { bestOf: 3 | 5 | 'friendly', sets }`. En 3 y 5, `matchWinner(setsWon, bestOf)` da el ganador por mayoría y ese mismo dato se usa como «partido terminado» en `match-state.ts`, `live-match.ts` (`finished`), `timeline.ts` (marcador de partido terminado y letrero), `match-end.ts`, el resumen, la imagen, «Seguir» y «Partidos anteriores». En amistosos el fin lo marca `match_end` (D3 de `partido-amistoso`).
- `nextSetNumber` y `validateInitialState` impiden sets después de la mayoría.
- El partido en directo guarda `bestOf` arriba y en `rules`; el servidor (`web/src/server`) valida las reglas.
- `packageVersion` escribe la versión más baja que representa el proyecto.

## Goals / Non-Goals

**Goals:**
- Separar en el dominio dos preguntas que hoy son una: **quién gana** y **si ha terminado**, para que cada vista use la que le toca.
- Ningún cambio de comportamiento sin la opción.

**Non-Goals:**
- Desempates por puntos o por diferencia de sets (clasificaciones de torneo).
- Sets a tiempo o un número de sets distinto de 3 o 5 (para eso está el amistoso).
- Una marca de «ganador» en el marcador del vídeo antes del último set.

## Decisions

### T1. Dato: `MatchRules.playAllSets?: boolean`

Opcional, ausente = `false`, solo válido con `bestOf` 3 o 5 (en un amistoso se elimina al cambiar de formato). No se añade un cuarto valor a `BestOf` porque las reglas de cada set, el set decisivo y todo lo demás son idénticos a 3 y 5; es una variante de cuándo termina, no un formato.

### T2. Dominio: `matchWinner` y `matchFinished`

- `matchWinner(setsWon, rules)`: igual que hoy (mayoría en 3 y 5; amistoso, el de D3).
- `matchFinished(state, rules)`: sin la opción, `matchWinner !== null` (hoy); con la opción, «se ha cerrado el set `bestOf`» (o el punto que lo gana, para el marcador, como hoy con la mayoría); en amistoso, `match_end`.
- `nextSetNumber` y el inicio de sets usan `matchFinished`, no `matchWinner`.
- `setsRemaining(state, rules)` para la línea «quedan N sets».

Con todos los sets el ganador por mayoría es siempre el que más sets tiene al final (si uno llega a ⌈n/2⌉, el otro no puede superarlo), así que el resultado final no necesita otra regla.

Cada uso de `matchWinner` como «terminado» se cambia a `matchFinished`; se buscan con el tipo: `matchWinner` pasa a recibir `rules` en lugar de `bestOf`, y TypeScript señala todas las llamadas.

### T3. Validaciones

- `validateInitialState`: con la opción, set de 1 a `bestOf` y sets ganados que sumen `setNumber - 1`, sin el límite de la mayoría.
- Cambiar la opción: activar si `!matchFinished`; desactivar si `matchWinner === null`. Mensajes: «El partido ya tiene ganador: no se puede dejar de jugar todos los sets.» y, al activar con el partido terminado, que hay que deshacer el último set.
- Cambiar de 5 a 3 con la opción: misma comprobación de hoy («Formato imposible») contando sets jugados, no ganados.

### T4. Vistas

- **Estudio, «Sets»**: casilla «Jugar todos los sets» bajo el texto de las reglas oficiales, visible (no plegada), solo en 3 y 5. Texto: «Partido al mejor de 3 sets; se juegan los 3 aunque uno ya esté ganado.»
- **Estudio, panel del marcador**: tras el set que da el ganador, «Ganador: <equipo> · queda 1 set» junto al marcador; «Finalizar set» y el siguiente set como en cualquier set.
- **Anotar**: casilla en «Datos para empezar» y en los ajustes, bajo «Se juega»; pregunta de cierre «… gana el set 25-20 y el partido.»; línea de ganador bajo los sets; la ventana de fin solo al terminar.
- **«Seguir»** y **«Partidos anteriores»**: la línea del ganador; «Continuar» hasta el final.
- **Marcador del vídeo** (`timeline.ts`): marcador de partido terminado y letrero desde el punto que gana el último set. Nada nuevo antes (Non-Goals).

### T5. Nube y paquete

- El servidor acepta `rules.playAllSets` (booleano opcional) y rechaza `true` con `friendly`. Se publica con la web (la API va en el mismo despliegue). Un seguidor con la web antigua en caché no conoce el campo: lo ignora al validar si la validación del cliente es tolerante, o falla; se comprueba y, si falla, se documenta en `problemas-frecuentes.md` («recargar la página»), como con el amistoso. Comprobado en la #249: la web anterior descarta el campo sin fallar. «Seguir» va bien, porque el resumen llega calculado, solo que sin la línea del ganador; pero lo que sale del registro (estadísticas, imagen, importar por código, tomar el control) da el partido por terminado al haber ganador, y anotar desde ella quita la opción. Se arregla al recargar: se documenta con el grupo 3. El resumen publica `playAllSets` para que «Seguir» sepa cuántos sets quedan.
- `packageVersion`: `playAllSets === true` → siguiente versión libre (ver P5 de `portada-personalizable`). El renderer solo necesita aceptar esa versión: el marcador ya llega dibujado en la línea de tiempo.

## Risks / Trade-offs

- [Algún sitio sigue usando «hay ganador» como «terminado»] → T2 cambia la firma para que el compilador los señale; pruebas de dominio para 3, 5 y amistoso, con y sin la opción, antes de tocar ninguna pantalla; prueba de la línea de tiempo con 2-0 y set 3.
- [Estadísticas y resumen con sets jugados tras decidir] → cuentan como cualquier set; pruebas con 3-0 y 2-1.
- [Seguidores con la web antigua] → ver T5.
- [Importar del directo un set suelto de un partido así] → el proyecto importado hereda `playAllSets`; prueba de importar el set 3 con 2-0.
