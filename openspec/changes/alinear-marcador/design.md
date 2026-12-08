# Design

## Context

Ver proposal.md. Comprobado en `scoreboard-svg.ts` y dibujando el marcador actual:

- La celda que lleva marcas dibuja su contenido `strip / 2` por encima del centro de la fila (`strip` es el hueco más el lado de la marca); las demás, en el centro. Ese es el desajuste de alturas.
- Las marcas se centran en toda la celda del equipo (horizontal) o van pegadas a su margen izquierdo (apilado), sin mirar dónde está el escudo.

## Goals / Non-Goals

**Goals:**
- Que sin marcas visibles los SVG sean idénticos a los actuales.

**Non-Goals:**
- Reorganizar las celdas.

## Decisions

### L1. Un eje por fila

Todas las celdas dibujan en el mismo eje, a `PADDING_Y + H/2` del borde superior de la fila, donde `H` es el contenido más alto. Las marcas van `MARKS_GAP` por debajo del escudo, y la fila crece por abajo solo lo que les falte: `alto = PADDING_Y × 2 + H/2 + max(H/2, hostHeight/2 + strip)`. Con los tamaños por defecto son 2 unidades más; con números grandes, ninguna.

Alternativas descartadas: subir solo los puntos con un `strip / 2` fijo, que deja los números descentrados aunque haya sitio; y mantener el eje en el centro geométrico, que obliga a reservar el hueco también arriba y hace la fila 14 unidades más alta.

### L2. Centro de las marcas

Cada celda con marcas indica el centro horizontal sobre el que van: el del escudo, o el del texto del nombre, o el de la celda. El lado común de las marcas se reduce para que quepan en ese elemento más `PADDING` a cada lado.

## Risks / Trade-offs

- **[El contenido queda algo por encima del centro de la fila cuando hay marcas]** → Es el precio de alinearlo todo; son pocos píxeles y las marcas ocupan el hueco.
- **[Cambian las imágenes de `fixtures/`]** → Se regeneran con `npm run fixtures` en el mismo PR.
