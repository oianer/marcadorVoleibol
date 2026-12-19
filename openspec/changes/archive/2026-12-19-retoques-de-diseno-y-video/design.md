# Design

## Context

Los campos de texto se estilan en `components.css`: fondo `--bg-surface-secondary` más una línea de acento (`box-shadow`). Las filas `ios-row--field` lo pasan a transparente sobre la tarjeta blanca, y por eso se ven blancos. Las celdas numéricas de #284 (`ios-cell__field > input`) no lo hacen y se quedan en gris. Los desplegables no llevan la línea de acento. En «Portada», `cover-panels.ts` monta «Plantilla» con `selectField` y «Restablecer» en una fila `actions` aparte.

## Goals / Non-Goals

**Goals:**
- Que cada retoque se vea como el resto de la interfaz, con los estilos que ya existen.

**Non-Goals:**
- Dar borde a los demás desplegables; cambiar límites o validación de los números.

## Decisions

**D1. Plantilla y «Restablecer» en una sola fila.** La fila de «Plantilla» lleva el nombre, el desplegable y «Restablecer» (`button--tinted`) a continuación, sin fila `actions` aparte ni su raya. Si no caben en una línea, el botón pasa debajo sin raya intermedia (la fila envuelve). El desplegable ocupa el ancho sobrante, con el texto a la izquierda.

**D2. Línea de acento solo en el desplegable de «Plantilla».** Una clase (`select--outlined`) le da el mismo `box-shadow` de acento y el mismo radio que a los campos de texto, y el foco los rodea con el mismo anillo. No se extiende a otros desplegables.

**D3. Fondo blanco en las celdas numéricas.** `.ios-cell__field > input` pone `background-color: var(--bg-surface)`, como los campos de las filas. La línea de acento y el foco no cambian. Alternativa descartada: cambiar `--bg-surface-secondary` en `input`, que afectaría a todos los campos de la aplicación.

**D4. «Horizontal», «Vertical» y «Escala» como filas de dos columnas.** Cada fila de `position-row__fields` es etiqueta (ancho de la más larga, «Horizontal») y a continuación campo y «%», alineados a la izquierda, sin `justify-content: space-between`. La altura mínima de cada fila es `--tap-min`, y el campo y el contenedor no pueden pasar de ella: los campos de filas contiguas no se tocan. Se comprueba a 1280 px y a 360 px.

**D5. «Cuándo se ve» entra en la lista de controles.** `createDesignControls` recibe el nodo de «Cuándo se ve» y lo coloca tras el grupo «Formato» y antes de «Se muestra»; `design-view.ts` deja de añadirlo al final. El orden queda: Formato, Cuándo se ve, Se muestra, Apariencia, Tamaños, Caja, Posición y escala.

**D6. «Carpeta de destino» como `row()`.** Etiqueta `ios-row__label` en el mismo tamaño y color que «Nombre del vídeo», la ruta (`path-field`) a continuación y el botón «Cambiar carpeta…» al final. Si no caben, la ruta y el botón pasan debajo como ya hacen en «Vídeo del partido» (`video-file`). Desaparece `rowLabel` y `.video-folder`.

## Risks / Trade-offs

- [Una ruta larga empuja el botón a otra línea] → La ruta se corta con puntos suspensivos o pasa debajo; ya ocurre con el vídeo del partido.
- [Solo un desplegable con borde puede parecer incoherente] → Es lo que se pide; si gusta, se extiende luego a los demás.
