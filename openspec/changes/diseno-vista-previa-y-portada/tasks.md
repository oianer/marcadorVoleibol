# Tasks

Cada grupo es una incidencia y un PR. El grupo 3 depende del 2; el 1 es independiente (toca `design-controls.ts`, como el 2: el segundo en fusionarse se pone al día con `main`). Todo PR que cambie algo visible actualiza `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`, con sus capturas.

## 1. [SONNET] Retoques de Equipos, Marcador y ajustes del diseño

- [x] 1.1 Recuadro blanco de «Alineación» en `teams-view.ts`/`teams.css` desde el principio (D10). Comprobar sin nadie y con dos personas
- [x] 1.2 «El vídeo no comienza con el principio del partido»/«Modificar los puntos de partida» y «Restablecer» de atajos con `button--tinted` (D9)
- [x] 1.3 Estado inicial desplegado con una sola línea, entre «Equipo B» y «Tiempos muertos ya pedidos», centrada (D9). Comprobar empezando en el set 1 y en el 3
- [x] 1.4 «Nombre que se muestra»: orden completo, abreviatura, corto y `abbreviation` por defecto en `createDesign` (D7). Pruebas: proyecto nuevo, «Nuevo», proyecto con `short`
- [x] 1.5 «Fondo» y «Texto» sin sangría y siempre visibles; solo «Principal» y «Secundario» anidados (D8)
- [ ] 1.6 Documentación y capturas de «Equipos», «Marcador» con el estado inicial y «Apariencia»
- [x] 1.7 `npm test`, `npm run lint` y `npm run build` en `web/`

## 2. [OPUS] Sección «Vista previa» y «Formato» en Diseño

- [ ] 2.1 Sección «Vista previa» con el interruptor «Partido / Portada / Alineación» y una sola ventana (D1); quitar el interruptor de `presentation-preview.ts`
- [ ] 2.2 Partir `createCoverEditor` en vista y paneles (D2); la vista va a la ventana, los paneles quedan de momento donde estaban
- [ ] 2.3 Un solo dueño del vídeo: recolocarlo al cambiar de vista. Verificar a mano marcador sobre el fotograma, portada encima del vídeo y vuelta a «Partido» arrastrando el marcador
- [ ] 2.4 Quitar «Modificar valores marcador» (y su icono si nadie más lo usa)
- [ ] 2.5 «Resolución» y «Momento» al final de «Formato»; «Momento» oculto sin eventos (D4). Comprobar que se conserva la resolución al cambiar de diseño
- [ ] 2.6 Columnas: izquierda «Vista previa», portada y alineación; derecha «Diseño» y ajustes; en estrecho, vista previa fija arriba. Comprobar a 1280 px y en móvil vertical
- [ ] 2.7 Documentación y capturas de «Diseño»
- [ ] 2.8 `npm test`, `npm run lint` y `npm run build` en `web/`

## 3. [OPUS] Recuadros «Portada» y «Alineación»

- [ ] 3.1 `presentation-card.ts` con dos recuadros plegables por su interruptor y los avisos al pie de cada uno (D3)
- [ ] 3.2 Paneles de `cover-panels.ts` dentro del recuadro «Portada», sin fondo propio; «Plantilla» como fila con «Restablecer»; «Elemento seleccionado» pasa a «Personalizar elementos»; elegir un elemento desde el panel pasa la vista previa a «Portada» (D2)
- [ ] 3.3 Imagen de fondo con «Elegir imagen», o «Cambiar imagen» y «Eliminar imagen» (D5). Pruebas de la función que quita la imagen sin uso
- [ ] 3.4 «Añadir patrocinador» con la biblioteca vacía lleva a «Patrocinadores» del proyecto (D6)
- [ ] 3.5 Verificar a mano: desactivar y activar la portada conserva los ajustes; portada encima del vídeo; plantilla y «Restablecer»; patrocinador con y sin biblioteca
- [ ] 3.6 Documentación y capturas de «Diseño» con la portada y la alineación
- [ ] 3.7 `npm test`, `npm run lint` y `npm run build` en `web/`

## Workflow follow-up

- Publicar la web tras fusionar los tres grupos.
- Regenerar el `.exe` solo cuando se pida.
- Archivar después de `reorganizar-pestanas-del-estudio`, `retoques-del-estudio`, `portada-personalizable` y `patrocinadores-en-el-video`.
