# Design

## Context

Cada número de `design-controls.ts` se monta con `number()`, que usa `row()` de `field.ts`: una fila `ios-row--field` donde el campo crece (`flex: 1 1 8rem`) hasta llenar el ancho. Ya existe `ios-row--short` (campo de `5ch`), pero sigue siendo una fila por número. El aviso de error va en un `<p>` debajo de cada fila. La opción A del montaje (lienzo «Diseño: Tamaños, Caja y Posición compactos») es la aprobada.

## Goals / Non-Goals

**Goals:**
- Una pieza reutilizable de celda numérica y una fila de celdas, sin tocar `number()` más que en cómo se pinta.

**Non-Goals:**
- Cambiar los campos de la portada (`cover-panels.ts`) o de los patrocinadores, aunque luego puedan usar la misma pieza.
- Cambiar límites, pasos o el modelo.

## Decisions

**D1. Celda = `<label>` con nombre encima y campo debajo.** `field.ts` añade `cell(label, control, { unit, accessibleName })`, que devuelve `<label class="ios-cell">` con el nombre, el campo y la unidad detrás. El campo lleva `aria-label` con el nombre completo («Radio de las esquinas», «Opacidad (%)»). Al ser un `<label>`, pulsar el nombre enfoca el campo. Alternativa descartada: la etiqueta al lado (opción B), que en un móvil se parte por sitios distintos en cada fila.

**D2. Fila de celdas = cuadrícula de tres columnas iguales.** `cellRow(...cells)` devuelve `<div class="ios-row ios-cells">` con `grid-template-columns: repeat(3, minmax(0, 1fr))`. Con tres columnas fijas, las celdas de «Caja» quedan alineadas entre sus dos filas; si una fila tiene dos celdas, la tercera columna queda vacía. Los nombres largos se acortan con puntos suspensivos si no caben (no debería pasar desde 360 px).

**D3. Campo de ancho fijo.** `width: calc(5ch + var(--space-4))`, como `ios-row--short`, para «125» o «2,5». La unidad va en un `<span>` gris detrás del campo, fuera de él.

**D4. Avisos por fila.** Cada celda sigue teniendo su `errorMessage`; los `<p>` de los avisos de una fila se colocan juntos debajo de ella (dentro del mismo contenedor de la fila, en la fila de la cuadrícula que abarca las tres columnas). Así no cambian ni los ids ni `aria-describedby`.

**D5. «Posición y escala» en dos columnas.** Una fila flex: a la izquierda una celda con «Posición» encima de la cuadrícula; a la derecha, tres filas de 44 px (`--tap-min`) con etiqueta a la izquierda y campo y «%» a la derecha. Tres por 44 px es el alto de la cuadrícula. Desaparece el `<p class="anchor-note">` y su estilo.

**D6. `color` en la celda.** «Color del borde» usa la misma celda con el botón de color en lugar del campo de número, para que quede alineado con «Borde».

## Risks / Trade-offs

- [El aviso queda debajo de la fila y no debajo de su campo] → El aviso no nombra el campo; el campo se marca como no válido (borde rojo), así que se ve cuál es. Solo puede haber un aviso a la vez por campo.
- [Etiquetas más cortas, menos explícitas] → El nombre completo sigue disponible en `aria-label` y el «%» detrás aclara la unidad; «Esquinas» y «Borde» se entienden dentro de «Caja».
- [Pruebas o capturas que buscan los nombres antiguos] → No hay pruebas que los busquen; las capturas de «Diseño» se repiten.
