# Tasks

Cada grupo es una incidencia y un PR; son independientes. Todo PR que cambie algo visible actualiza `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`, con sus capturas.

## 1. [SONNET] Diseño: campos blancos, «Posición y escala» y «Cuándo se ve»

- [ ] 1.1 Fondo blanco en las celdas numéricas de «Tamaños», «Caja» y «Posición y escala» (D3); comprobar que la línea de acento, el foco y el borde rojo de un valor no válido se mantienen
- [ ] 1.2 «Horizontal», «Vertical» y «Escala» con la etiqueta junto al campo y los campos sin tocarse (D4). Comprobar a 1280 px y a 360 px, y que arrastrar el marcador sigue actualizando «Horizontal» y «Vertical»
- [ ] 1.3 «Cuándo se ve» tras «Formato» y antes de «Se muestra» (D5); comprobar que sigue guardando y avisando cuando el marcador no llegará a verse
- [ ] 1.4 `docs/documento-funcional.md` y `docs/guia-de-uso.md`; capturas de «Diseño» (`exe-25`, `exe-26`, `exe-27`)
- [ ] 1.5 `npm test`, `npm run lint` y `npm run build` en `web/`

## 2. [SONNET] Portada: «Plantilla» y «Restablecer» en una línea

- [ ] 2.1 «Plantilla», desplegable y «Restablecer» en una sola fila, sin raya entre ellos (D1)
- [ ] 2.2 Borde de acento en el desplegable de «Plantilla» (D2); comprobar el foco y que los demás desplegables no cambian
- [ ] 2.3 Comprobar que «Restablecer» sigue devolviendo la plantilla elegida a su estado y que a 360 px no se superponen
- [ ] 2.4 `docs/documento-funcional.md` y `docs/guia-de-uso.md`; captura de «Diseño» con la portada
- [ ] 2.5 `npm test`, `npm run lint` y `npm run build` en `web/`

## 3. [SONNET] Vídeo: «Carpeta de destino» como una etiqueta normal

- [ ] 3.1 «Carpeta de destino» con el mismo formato que «Nombre del vídeo», la ruta a continuación y «Cambiar carpeta…» al final; quitar `rowLabel` y `.video-folder` (D6)
- [ ] 3.2 Comprobar con una ruta corta, una larga y sin carpeta elegida («La del vídeo.»), a 1280 px y a 360 px
- [ ] 3.3 `docs/documento-funcional.md` y `docs/guia-de-uso.md`; captura de «Vídeo» (`exe-29`)
- [ ] 3.4 `npm test`, `npm run lint` y `npm run build` en `web/`

## Workflow follow-up

- Publicar la web tras fusionar los tres grupos.
- Regenerar el `.exe` solo cuando se pida.
- Archivar tras fusionar y verificar.
