# Proposal

## Why

Tras las últimas reorganizaciones de «Diseño» y «Vídeo» quedan cinco detalles que descuadran:

- En «Portada», «Plantilla» y su botón «Restablecer» van en filas separadas por una raya, como si no tuvieran relación, y el desplegable no muestra dónde acaba.
- Los campos numéricos de «Tamaños», «Caja» y «Posición y escala» tienen el fondo gris; todos los demás campos de texto lo tienen blanco.
- En «Posición y escala», «Horizontal», «Vertical» y «Escala» tienen los campos pegados entre sí y muy lejos de su nombre.
- «Cuándo se ve» queda al final de la columna, lejos de «Formato», con el que se configura el vídeo.
- En «Vídeo», «Carpeta de destino» es la única etiqueta con otro formato: pequeña, gris y con la ruta debajo.

## What Changes

- **Plantilla y «Restablecer» en una línea**: sin raya entre ellos. El desplegable de «Plantilla» lleva un borde del color de acento, como los campos de texto, para que se vea su tamaño.
- **Campos numéricos con fondo blanco**, como el resto de los campos de texto, manteniendo la línea de color de acento.
- **«Posición y escala»**: la etiqueta de «Horizontal», «Vertical» y «Escala» junto a su campo, sin hueco entre ambos, y los campos de las tres filas sin tocarse ni superponerse.
- **«Cuándo se ve» tras «Formato»**: el recuadro sube a continuación de «Formato» y antes de «Se muestra».
- **«Carpeta de destino» como una etiqueta normal**, igual que «Nombre del vídeo» o «Calidad»: el nombre a la izquierda, la ruta a continuación y «Cambiar carpeta…» al final.

## Capabilities

### New Capabilities
<!-- Ninguna -->

### Modified Capabilities
- `scoreboard-designer`: fondo de los campos numéricos, disposición de «Horizontal», «Vertical» y «Escala» y lugar de «Cuándo se ve».
- `cover-editor`: «Plantilla» y «Restablecer» en una línea y borde del desplegable.
- `video-composition`: aspecto de «Carpeta de destino».

## Impact

- Web (`web/src`): `components/cover-panels.ts`, `components/design-controls.ts`, `app/design-view.ts`, `app/video-view.ts` y estilos `components.css`, `design.css` y `video.css`.
- Sin cambios en el modelo del proyecto, el paquete exportado ni el renderer.
- Documentación: `docs/documento-funcional.md`, `docs/guia-de-uso.md` y capturas de «Diseño» (`exe-25`, `exe-26`, `exe-27`) y «Vídeo» (`exe-29`).
- Fuera de alcance: el resto de desplegables (siguen sin borde), los campos numéricos de la portada y de los patrocinadores, y los límites y la validación de los números.
