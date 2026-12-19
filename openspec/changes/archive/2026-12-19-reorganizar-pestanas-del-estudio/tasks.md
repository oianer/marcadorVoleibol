# Tasks

Cada grupo es una incidencia y un PR. El grupo 3 depende del 2; los grupos 1, 2 y 4 son independientes (el 2 y el 4 tocan `match-view.ts`: el segundo en fusionarse se pone al día con `main`). Todo PR que cambie algo visible actualiza `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`, con sus capturas.

## 1. [SONNET] Botón «Patrocinadores» y «Sugerencias»

- [x] 1.1 Botón «Patrocinadores» de `home-view.ts` y `disputed-view.ts` oculto si la biblioteca está vacía (D7). Pruebas: vacía, con uno, tras quitar el último
- [x] 1.2 «Sugerencias» en la fila de la paleta de `teams-view.ts` y su etiqueta accesible (D9)
- [x] 1.3 Documentación: botón de la biblioteca y «Sugerencias» en `documento-funcional.md` y `guia-de-uso.md`; capturas del inicio sin patrocinadores y de «Equipos» con escudo
- [x] 1.4 `npm test`, `npm run lint` y `npm run build` en `web/`

## 2. [OPUS] Formato con reglas oficiales en «Partido»

- [x] 2.1 Formulario de reglas sacado de `sets-view.ts` (D1): «Según reglas oficiales», su texto (D3) y, al desmarcar, «Jugar todos los sets», «Puntos set normal», «Puntos último set», «Diferencia puntos para ganar set» y «Número tiempos muertos»; en amistoso, sin los dos primeros. Dentro del recuadro «Formato», bajo el selector
- [x] 2.2 Correspondencia campos ↔ `rules.sets` (D2): sets normales, decisivo, diferencia y tiempos muertos comunes; unificar al guardar. Funciones puras con pruebas: oficiales, 21/11 al mejor de 5, amistoso, sets normales distintos
- [x] 2.3 Marcar «Según reglas oficiales» restablece las reglas y quita «Jugar todos los sets», con el rechazo de `playAllSetsProblem`; avisos al pie del recuadro y campos marcados. Pruebas de los escenarios de `volleyball-rules`
- [x] 2.4 Quitar de «Sets» las reglas y «Jugar todos los sets» (queda solo el estado inicial hasta el grupo 3)
- [x] 2.5 Documentación: «Partido» y «Formato» en `documento-funcional.md` y `guia-de-uso.md`; capturas de «Partido» con las reglas oficiales y desplegadas
- [x] 2.6 `npm test`, `npm run lint` y `npm run build` en `web/`

## 3. [OPUS] Estado inicial en «Marcador» y sin pestaña «Sets»

- [x] 3.1 Formulario de estado inicial sacado de `sets-view.ts` (D1) en la tarjeta de inicio de set, tras «El vídeo no comienza con el principio del partido», solo sin ningún `set_start`; desplegado al entrar si el estado no es el de partida (D4)
- [x] 3.2 «Saca» de la tarjeta guarda `initialState.serving` antes del primer set; la tarjeta se recalcula con cada cambio válido; textos de la confirmación sin «Sets». Pruebas de los escenarios de `scoring-and-events`
- [x] 3.3 Quitar la sección `sets` y `sets-view.ts` (D8); `#/proyecto/<id>/sets` lleva a «Partido». Prueba en `routes.test.ts`
- [x] 3.4 Textos que mencionan «Sets»: aviso del formato (D5), `design-controls.ts` y comentarios
- [x] 3.5 Verificar a mano: proyecto que empieza en el set 3 con resultados anteriores, empezar el set, comprobar el marcador en «Diseño» y que el set 2 ofrece «Modificar los puntos de partida»
- [x] 3.6 Documentación: quitar «Sets» y describir el estado inicial en «Marcador» en `documento-funcional.md`, `guia-de-uso.md` y, si aplica, `problemas-frecuentes.md`; capturas de «Marcador» con el estado inicial desplegado; retirar las de «Sets» (`exe-10`, `exe-11`, `exe-76`)
- [x] 3.7 `npm test`, `npm run lint` y `npm run build` en `web/`

## 4. [SONNET] Portada y alineación en «Diseño»

- [x] 4.1 `presentationCard` a un componente propio, fuera de `match-view.ts`, y montado en la columna izquierda de `design-view.ts` bajo la resolución y el momento (D6)
- [x] 4.2 Estilos: columna izquierda sin `sticky` en ancho; orden en estrecho con la portada al final. Comprobar a 1280 px y en móvil vertical
- [x] 4.3 Verificar a mano que activar la portada, su colocación encima del vídeo, las duraciones y los avisos funcionan igual que antes desde «Diseño»
- [x] 4.4 Documentación: portada y alineación en «Diseño» en `documento-funcional.md` y `guia-de-uso.md`; capturas de «Partido» y «Diseño» (`exe-05`, `exe-06`, `exe-25`)
- [x] 4.5 `npm test`, `npm run lint` y `npm run build` en `web/`

## Workflow follow-up

- Publicar la web tras fusionar los cuatro grupos.
- Regenerar el `.exe` solo cuando se pida.
- Archivar después de `patrocinadores-en-el-video`, `colores-desde-el-escudo`, `jugar-todos-los-sets`, `retoques-del-estudio` y `portada-personalizable`.
