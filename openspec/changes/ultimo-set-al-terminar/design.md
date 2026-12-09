# Design

## Context

Ver proposal.md. Estado actual comprobado en `scoreboard-svg.ts`:

- `ScoreboardState` ya lleva lo necesario: `score`, `resultsBefore` y `matchEnd`, que es también quien gana el último set.
- `drawScoreboard` decide qué resultados se dibujan y reserva el tamaño de la imagen con el marcador normal más grande y el final (F2 de `fin-del-partido`).
- El alto de fila es el de la celda más alta, que puede ser la de los puntos.
- En el horizontal, el tamaño de las parejas sale del ancho del marcador y de `slots.results`; al terminar se conserva el de antes (F3 de `fin-del-partido`).

## Goals / Non-Goals

**Goals:**
- No tocar el renderer, el formato, el diseño guardado ni `match-state.ts`.
- Generar los mismos SVG que ahora si el partido no termina o la opción está desactivada.

**Non-Goals:**
- Un diseño propio para la pantalla final.

## Decisions

### U1. Se decide al dibujar

En `drawScoreboard`, con `visible.previousSets` y `state.matchEnd`, los resultados son `resultsBefore` más `{ score, winner: matchEnd }`. Correcciones y deshacer funcionan sin casos nuevos.

Alternativa descartada: añadirlo a `resultsBefore` en `MatchState`. Dejaría de significar «antes del actual» y, si luego se corrige el marcador, habría que quitarlo.

### U2. Sin puntuación en grande

En ese mismo caso no se dibujan las celdas de puntos. El resultado del último set se añade aunque el diseño las oculte: lo que cuenta es la opción de sets anteriores.

Las marcas de tiempos muertos que iban bajo los puntos pasan bajo los sets ganados, que al terminar se ven siempre. Lo demás sigue decidiéndose con `design.visible` (F3).

### U3. Nada cambia de tamaño

- **Alto de fila**: el mismo que con los puntos, para que los nombres y escudos no se muevan ni el marcador encoja a lo alto.
- **Ancho en el apilado**: el que resulte; lo normal es que se estreche un poco.
- **Parejas del horizontal**: el tamaño se calcula desde el principio para una más si el partido termina, con el ancho del marcador antes de terminar.
- **Ancho en el horizontal**: el mayor entre la fila sin puntos y la franja de parejas. Si sobra sitio en la fila, queda en el centro, entre los dos equipos, y sus celdas siguen pegadas a los lados.

Alternativa descartada: estrechar siempre el horizontal hasta la fila. Obligaría a encoger los resultados justo al final.

### U4. Sitio reservado

Al calcular el tamaño de la imagen, el marcador final lleva un resultado más que el normal y no lleva puntos. `slots.results` sigue contando solo los anteriores; la pareja de más sale de `slots.matchEnd`.

## Risks / Trade-offs

- **[En un proyecto que termina, las parejas del horizontal pueden verse algo menores desde el principio]** → Solo si no cabía una más; así no encogen al final.
- **[En Sets solo se indicó cuántos ganó cada equipo y el último set queda solo en la lista]** → El diseñador ya avisa de que faltan resultados.
- **[El resultado del último punto se ve más pequeño]** → Es lo pedido; quien lo prefiera en grande puede desactivar los sets anteriores.
