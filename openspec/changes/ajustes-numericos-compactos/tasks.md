# Tasks

Un solo grupo, una incidencia y un PR.

## 1. [SONNET] Celdas compactas en Tamaños, Caja y Posición y escala

- [x] 1.1 `cell()` y `cellRow()` en `components/field.ts` con sus estilos en `components.css` (D1-D3); comprobar con el teclado que pulsar el nombre enfoca el campo y que el lector de pantalla lee el nombre completo
- [x] 1.2 «Tamaños» y «Caja» con celdas en `design-controls.ts`: nombres «Esquinas» y «Borde», «%» detrás de «Opacidad», «Color del borde» en celda (D6), avisos debajo de la fila (D4). Comprobar a 1280 px y a 360 px: Tamaños en una fila, Caja en dos
- [x] 1.3 «Posición y escala» con la cuadrícula a la izquierda y los tres números a su derecha (D5); quitar `anchor-note`. Comprobar que arrastrar el marcador actualiza «Horizontal» y «Vertical» y que escribir 300 en «Números» muestra «Entre 12 y 200.»
- [ ] 1.4 `docs/documento-funcional.md` (tabla de 4.7) y `docs/guia-de-uso.md` («Distancia al borde» pasa a «Horizontal» y «Vertical»); capturas de «Diseño» (`exe-25`, `exe-26`, `exe-27`)
- [x] 1.5 `npm test`, `npm run lint` y `npm run build` en `web/`

## Workflow follow-up

- Publicar la web tras fusionar.
- Regenerar el `.exe` solo cuando se pida.
- Archivar el cambio tras fusionar y verificar.
