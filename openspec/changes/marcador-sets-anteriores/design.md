# Design

## Context

Ver proposal.md. Estado actual comprobado en el código:

- `MatchState` acumula `setsWonBefore`, pero no los resultados. Los de antes del proyecto están en `initialState.previousSets`, que puede ser `results` o solo `won`.
- `timeline.json` tiene un único `size`: todas las imágenes de un paquete miden igual.
- `drawScoreboard` ya reserva sitio transparente para el letrero (E3) y devuelve `board: { top, height }`, que usa el arrastre.
- El validador de importación ignora los campos desconocidos y rechaza los que faltan.

## Goals / Non-Goals

**Goals:**
- No tocar el renderer ni la versión de esquema.
- Con la opción desactivada, generar exactamente los mismos SVG que ahora.

**Non-Goals:**
- Colores o tamaños propios para los resultados.

## Decisions

### S1. El historial forma parte del estado del partido

`MatchState` gana `resultsBefore: readonly { score, winner }[]`, paralelo a `setsWonBefore`: parte de `initialState.previousSets` si es `results` y, en cada `set_start`, añade el set que se deja si tenía ganador. Un set sin terminar no entra, igual que no cuenta en los sets ganados. `ScoreboardState` lo lleva tal cual, así que la línea temporal, las correcciones y deshacer funcionan sin casos nuevos.

Alternativa descartada: calcularlo al dibujar recorriendo los eventos. Duplica las reglas fuera de `match-state.ts`.

### S2. Imagen del tamaño máximo, marcador del tamaño de cada momento

La imagen se dimensiona para el mayor número de resultados que llega a verse en el proyecto (como `mostTimeouts` con las marcas). En cada estado se dibuja solo lo que hay, pegado al lado del anclaje y centrado en los ejes centrados; el resto es transparente. El fondo, el borde y el letrero siguen al marcador dibujado. `board` pasa a `{ left, top, width, height }`.

Con un vídeo por set el historial no cambia y no sobra ningún hueco.

Alternativa descartada: columnas vacías reservadas. En el 1.er set se verían hasta cuatro huecos.

### S3. Dibujo

- Cifras a 0,6 veces el tamaño de los puntos.
- Ganador: rectángulo con el color principal de su equipo y cifra con su color de texto. Perdedor: color de texto general al 55 % de opacidad. Solo rectángulos y textos, que resvg dibuja igual que el navegador.
- Apilado: celdas de ancho fijo de dos cifras, entre sets ganados y puntos.
- Horizontal: franja inferior con las parejas centradas; si no caben en el ancho, se reducen. El ancho del marcador no cambia.
- Si se ocultan todos los demás elementos, se dibujan solo los resultados.

### S4. Campo opcional, sin esquema 3

`visible.previousSets: boolean`. El validador lo toma como `false` si falta; se guarda y exporta siempre. Sirve igual para paquetes, proyectos en disco e IndexedDB, sin migración.

Alternativa descartada: subir a la versión 3. Obliga a cambiar el renderer y los fixtures por un campo que el renderer no lee. Una aplicación anterior ignora el campo y dibuja el paquete bien, porque las imágenes ya vienen hechas.

## Risks / Trade-offs

- **[El apilado se ensancha con cada set y puede tapar juego]** → Es opcional; se puede usar la abreviatura o reducir la escala.
- **[La parte reservada impide llevar el marcador del todo al borde contrario]** → Al arrastrarlo a la otra mitad cambia el anclaje, como con el letrero.
- **[Centrado, el marcador se desplaza al crecer]** → Solo ocurre al empezar un set.
- **[Faltan resultados anteriores y los que se ven parecen los primeros]** → El diseñador avisa; se arregla en **Sets** con «Con sus resultados».
