# Proposal

## Why

En «Diseño», «Tamaños», «Caja» y «Posición y escala» dan a cada número (de tres cifras como mucho) una fila entera con un campo que ocupa todo el ancho. Las tres secciones suman once filas y obligan a desplazarse mucho para algo que cabe en pocas líneas.

## What Changes

- **Celdas en fila**: cada ajuste numérico pasa a ser una celda con el nombre encima y un campo estrecho debajo, con el ancho justo para tres cifras y un decimal. Van tres celdas por fila, alineadas de una fila a otra, también en un móvil de 360 px. Es la opción A del montaje.
- **Tamaños**: «Números», «Nombres» y «Escudos» en una sola fila.
- **Caja**: dos filas. En la primera, «Opacidad», «Esquinas» y «Separación»; en la segunda, «Borde» y «Color del borde».
- **Posición y escala**: la cuadrícula de anclajes, con «Posición» encima, a la izquierda. A su derecha, uno debajo de otro, «Horizontal», «Vertical» y «Escala», con la etiqueta al lado del campo y sin pasar del alto de la cuadrícula. Desaparece la nota «Distancia al borde (% del vídeo)».
- **Nombres más cortos y unidad detrás**: «Radio de las esquinas» pasa a «Esquinas» y «Grosor del borde» a «Borde». «Opacidad (%)» y «Escala (%)» pierden el «(%)», y el «%» va detrás del campo, también en «Horizontal» y «Vertical». Los lectores de pantalla leen el nombre completo, con la unidad.
- Los límites, la validación, el aviso «Entre X y Y.» y el arrastre en la vista previa no cambian.

## Capabilities

### New Capabilities
<!-- Ninguna -->

### Modified Capabilities
- `scoreboard-designer`: disposición compacta de los ajustes numéricos de «Tamaños», «Caja» y «Posición y escala».

## Impact

- Web (`web/src`): `components/field.ts` (celda numérica), `components/design-controls.ts` y estilos `styles/components.css` y `styles/design.css`.
- Sin cambios en el modelo del proyecto, el paquete exportado ni el renderer.
- Documentación: `docs/documento-funcional.md` (tabla de 4.7), `docs/guia-de-uso.md` («Distancia al borde») y capturas de «Diseño».
- Fuera de alcance: los campos numéricos de la portada y de los patrocinadores, que siguen como están.
