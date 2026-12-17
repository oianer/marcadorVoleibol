# Design

## Context

Tras `reorganizar-pestanas-del-estudio`, la columna izquierda de «Diseño» (`design-view.ts`) apila: la vista previa del marcador (`design-preview.ts`, con «Resolución» y «Momento»), «Modificar valores marcador» y `presentation-card.ts`, que a su vez pinta un `listGroup` para la portada y otro para la alineación, y la vista previa de la presentación (`presentation-preview.ts`) con su propio interruptor «Portada / Alineación». Con «Portada», esa segunda vista previa es el editor (`cover-editor.ts`), cuyos paneles (`cover-panels.ts`: «Plantilla», «Fondo», «Mostrar», «Elemento seleccionado», «Añadir») son plegables sueltos, cada uno con su fondo blanco.

## Goals / Non-Goals

**Goals:**
- Una única ventana de vista previa con tres vistas.
- Portada y alineación en un recuadro cada una, plegables con su interruptor.
- Retoques visuales de «Equipos», «Marcador» y los ajustes del diseño.

**Non-Goals:**
- Cambios en el modelo, el paquete exportado o el renderer.
- Cambiar el comportamiento del editor de la portada (arrastrar, plantillas, capas).
- Revisar otros botones `button--plain` fuera de «Marcador» (volver, cola, barra de estado).

## Decisions

### D1. Un componente «Vista previa» que aloja las tres vistas
`design-view.ts` crea una sección «Vista previa» con un `segmented` «Partido / Portada / Alineación» (por defecto `match`) y un único hueco donde se monta, según el valor, el escenario de `design-preview.ts`, el `cover-editor` (solo su vista previa) o el dibujo de la alineación de `presentation-preview.ts`. Las tres vistas se crean una vez y se ocultan con `hidden`, para no perder el arrastre en curso ni recargar escudos. El vídeo (`player.media`) solo puede estar en un sitio: al cambiar de vista se recoloca en la que lo necesite (marcador sobre el fotograma o portada encima del vídeo).
- Alternativa descartada: tres ventanas apiladas (lo de ahora), que es lo que confunde.
- El interruptor interno de `presentation-preview.ts` desaparece.

### D2. El editor de la portada se parte en vista y paneles
`createCoverEditor` devuelve por separado el nodo de la vista previa (para D1) y los paneles (para el recuadro «Portada»), con el mismo estado compartido (`selected`, `working`). Seleccionar un elemento en el panel «Personalizar elementos» con la ventana en otra vista la pasa a «Portada», para que se vea lo que se toca. Tocar cualquier otro ajuste del recuadro no cambia la vista.

### D3. Recuadros «Portada» y «Alineación»
`presentation-card.ts` devuelve dos `listGroup`: «Portada» y «Alineación». Cada uno empieza con `choice(toggle, …)`; el resto va en un contenedor con `hidden = !enabled`. Los paneles de `cover-panels.ts` pierden su fondo blanco propio (`fold` sin `ios-list` exterior) y quedan como filas plegables del recuadro, con un divisor como las demás filas. «Plantilla» deja de ser un plegable: es una fila `row('Plantilla', select)` seguida de «Restablecer» (`button--tinted`). Los avisos de `presentationWarnings` se reparten según su pantalla al pie de cada recuadro.

### D4. «Resolución» y «Momento» en «Formato»
`createDesignPreview` deja de devolver la lista con los dos desplegables y expone `resolutionRow` y `momentRow`; `createDesignControls` recibe esos nodos y los añade al final del recuadro «Formato». `momentRow.hidden` es `true` si `momentsOf(project)` solo tiene «Antes del primer evento». Como los controles se rehacen al cambiar de diseño (`showDesign`), los nodos se pasan cada vez, sin recrearlos, para conservar el valor elegido.

### D5. Imagen de fondo con «Cambiar» y «Eliminar»
En `cover-panels.ts`, el grupo de imagen muestra «Elegir imagen…» si `background.kind !== 'image'` (o se está esperando una), y «Cambiar imagen…» y «Eliminar imagen» (`button--destructive`) si hay imagen. «Eliminar imagen» pone el fondo en `{ kind: 'color' }` (color del diseño), quita la imagen de `design.images` si nada más la usa, y deja `waitingForImage = true` para que el desplegable siga en «Imagen». Es el mismo estado que hoy al elegir «Imagen» antes de cargar el archivo.

### D6. «Añadir patrocinador» con la biblioteca vacía
Si `sponsors.list()` devuelve una lista vacía, en vez del diálogo se navega a `projectHash(id, 'sponsors')`. El panel recibe una función `openSponsors` en su contexto para no depender de las rutas.

### D7. Nombre que se muestra
`NAME_STYLES` se reordena (`full`, `abbreviation`, `short`) y `createDesign` usa `nameStyle: 'abbreviation'`. Los diseños guardados conservan su valor; no hace falta migración. Los diseños creados con «Nuevo» usan `createDesign`, así que también lo heredan; «Duplicar» copia el del activo.

### D8. «Fondo» y «Texto» sin sangría
En `design-controls.ts`, solo `primary` y `secondary` llevan `ios-row--nested` y se ocultan con el interruptor; `background` y `text` van después, sin clase, siempre visibles.

### D9. Botones de «Marcador» y separadores
`accumulatedToggle` (`scoreboard-view.ts`) y «Restablecer» (`shortcut-settings.ts`) pasan de `button--plain` a `button--tinted`. En `initial-state-form.ts`/`scoreboard.css`, las filas del estado inicial dentro de la tarjeta de inicio de set quitan sus divisores (`::before`/bordes de `ios-row` y de los encabezados de lista) y se deja un único separador antes del encabezado «Tiempos muertos ya pedidos», con el mismo margen arriba y abajo.

### D10. Alineación en «Equipos»
`.players:empty { display: none }` deja el grupo sin fondo cuando no hay nadie. El recuadro blanco pasa a ser del propio `players-editor` (fondo, radio y relleno de `ios-list`), con la lista, el contador y «Añadir a la alineación» dentro; la lista vacía sigue sin ocupar sitio.

## Risks / Trade-offs

- [El vídeo se mueve entre vistas] → Un solo dueño del `player.media` en `design-view.ts`, que lo coloca al cambiar de vista; probar cambiar de vista con la portada encima del vídeo y volver a «Partido».
- [Cambios que dependen de otros sin archivar] → MODIFIED sobre requisitos que añaden `retoques-del-estudio`, `reorganizar-pestanas-del-estudio`, `portada-personalizable` y `patrocinadores-en-el-video`: se archiva después de ellos.
- [Recuadro de la portada muy largo] → Los cuatro apartados empiezan plegados.
