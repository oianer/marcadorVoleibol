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

### L1. El centro de la fila

Nombre, saque y cifras se dibujan en el centro de la fila. El escudo sube `strip / 2` (`strip` es el hueco más el lado de la marca), de modo que escudo y marcas quedan centrados como un bloque. Las marcas de los dos equipos van a la misma altura, `MARKS_GAP` por debajo de lo que más baje: el escudo ya subido o, sin escudo, el texto, contando los descendentes del nombre. La fila mide lo necesario para que quepan con el mismo margen arriba y abajo: `alto = max(contenido más alto, 2 × fondo de las marcas) + PADDING_Y × 2`. Con escudos más altos que el nombre es la misma altura de antes.

Alternativas descartadas: centrar también el escudo, que deja un hueco vacío arriba y agranda el marcador; y un eje común por encima del centro, a la altura del escudo, que descentra el nombre y las cifras.

### L2. Centro de las marcas

Cada celda con marcas indica el centro horizontal sobre el que van: el del escudo, o el del texto del nombre, o el de la celda. El lado común de las marcas se reduce para que quepan en ese elemento más `PADDING` a cada lado.

## Risks / Trade-offs

- **[El centro del escudo queda algo por encima del nombre cuando hay marcas]** → Es lo elegido: son pocos píxeles y el conjunto con las marcas queda centrado.
- **[Sin escudo, las marcas bajo el nombre piden sitio por abajo]** → La fila crece unas unidades, con el mismo margen arriba para que el nombre siga centrado.
- **[Cambian las imágenes de `fixtures/`]** → Se regeneran con `npm run fixtures` en el mismo PR.
