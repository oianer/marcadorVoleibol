# Tasks

Cada grupo es una incidencia y un PR. Todo PR que cambie una pantalla actualiza `docs/documento-funcional.md`, y `docs/guia-de-uso.md` si les afecta. **Las capturas de `docs/capturas/` no se rehacen en los grupos 1 a 7**: se hacen todas juntas en el grupo 9, y solo cuando la persona usuaria dé el ok final al nuevo aspecto.

## 1. Auditoría de pruebas y semántica de los controles

- [x] 1.1 Confirmar que ninguna prueba de Vitest recorre el DOM ni selecciona por clase (hoy el entorno es `node` y no hay `jsdom`); dejar constancia en `docs/desarrollo.md` de la regla de D9 para las pruebas que se escriban; verificar con `grep` de `querySelector`, `classList` y `className` en `*.test.ts`
- [x] 1.2 Dar semántica a los controles que van a cambiar de aspecto: `role="switch"` en las casillas de mostrar u ocultar, `<fieldset>` con `<legend>` en los grupos de opciones, `aria-pressed` o nombre accesible en los botones de punto, `aria-current` en la navegación; verificar con el árbol de accesibilidad de las DevTools en «Diseño», «Marcador» y anotar, y con `npm test`

## 2. Variables y base

- [x] 2.1 Crear `web/src/styles/tokens.css` con las variables de D2 en claro y oscuro (`prefers-color-scheme`), la escala de espaciado y `prefers-reduced-motion`; verificar cambiando el tema de Windows con `npm run dev` abierto
- [x] 2.2 Crear `web/src/styles/reset.css` con tipografía de interfaz, `antialiased`, `.numeric` (`tabular-nums`), foco con `:focus-visible`, `user-select` según D4, barras de desplazamiento finas y `[hidden]`/`.visually-hidden` desde `base.css`; poner `color-scheme: light dark` e importar ambas en `main.ts` antes que el resto; verificar que todas las pantallas siguen funcionando con las hojas antiguas y con `npm run lint` y `npm run build`

## 3. Componentes

- [x] 3.1 En `web/src/styles/components.css`: botones (`--filled`, `--tinted`, `--plain`, `--destructive`) con `--tap-min` y `:active` a 0,97, campos sin borde con anillo de foco y píldoras; verificar en una página de muestra en `web/svg-comparison/` o con `npm run dev`
- [x] 3.2 Listas agrupadas `.ios-list`/`.ios-row` con divisores sangrados de `--hairline`, título de grupo y nota al pie; verificar a 375 y 1280 px
- [x] 3.3 Interruptor `.ios-switch` y control segmentado `.ios-segmented` solo con CSS sobre `checkbox`/`radio`; verificar con ratón, teclado (tabulador, espacio, flechas) y con `prefers-reduced-motion`
- [x] 3.4 Barra translúcida `.glass-bar` con alternativa opaca (`@supports not` y `prefers-reduced-transparency`), barra de estado `.status-bar` y hojas `<dialog>` con `::backdrop` desenfocado, entrada animada y anclaje inferior por debajo de 600 px; aplicar a los cinco diálogos existentes; verificar cada diálogo en el navegador y en el `.exe` regenerado

## 4. Shell principal

- [x] 4.1 Cabecera `.glass-bar` fija con logotipo y «Marcador» enlazando a la portada, y nombre y acciones del proyecto; navegación de secciones como segmentado desplazable con `aria-current`, sin cambiar `routes.ts`; verificar con `routes.test.ts` y navegando por todas las secciones con atrás y adelante
- [x] 4.2 Barra de estado de D7: guardado (sustituye a `save-warning`), progreso del vídeo en el `.exe` desde cualquier sección y versión; verificar provocando un fallo de guardado y generando un vídeo mientras se cambia de sección
- [ ] 4.3 Portada de la web y partidos disputados con los nuevos botones y bloques desplegados (`app-home`); verificar todos los escenarios de `app-home` a 375 y 1280 px, en claro y oscuro, y en el `.exe`

## 5. Consola de control y escenario

- [ ] 5.1 Componente `.stage` con fondo `#111113`, cuadrícula de transparencia y píldora «EN DIRECTO»/«LOCAL»; usarlo en la vista previa del diseño, el reproductor de «Marcador» y la presentación; verificar que arrastrar el marcador sobre la vista previa sigue funcionando con ratón, dedo y flechas
- [ ] 5.2 Pantalla de anotar: zonas de equipo como botones grandes, cifras tabulares, barra inferior de deshacer, tiempo muerto y saque con separación mínima de 8 px, siempre en oscuro; verificar en un móvil real en horizontal anotando un set entero, con la red cortada y recuperada
- [ ] 5.3 Pantalla de seguir y cuentas atrás con el mismo tratamiento; verificar siguiendo un partido desde otro dispositivo
- [ ] 5.4 Consola de «Marcador» del `.exe` bajo el escenario; verificar los escenarios de `scoring-and-events` y los atajos de teclado

## 6. Configuración, gestión y vídeo

- [ ] 6.1 «Partido», «Equipos» y «Sets» como listas agrupadas con interruptores y segmentados; verificar crear, editar y eliminar equipos, escudos y alineación
- [ ] 6.2 «Cronología» con filas de lista, píldoras para avisos, cifras tabulares en tiempos y filtros segmentados; verificar buscar, filtrar, editar, insertar, desplazar y sincronizar eventos
- [ ] 6.3 «Diseño» con listas agrupadas por bloque (formato, elementos visibles, apariencia, posición, inicio y fin) junto al escenario; verificar que cada control actualiza la vista previa al instante
- [ ] 6.4 «Vídeo» del `.exe`: ajustes en lista agrupada, progreso y resultado; verificar generar, cancelar y abrir la carpeta con `build.ps1` y `smoke-test.ps1`
- [ ] 6.5 Lista de proyectos, importación por ZIP y por código y exportación; verificar los escenarios de `project-management` y `project-import-export`; borrar `base.css` y las hojas antiguas ya vacías

## 7. Acabado televisivo del marcador

- [ ] 7.1 Campo opcional `finish` en `ScoreboardDesign`, `optional(…, 'flat')` en `project-parser.ts`, `'broadcast'` en el diseño por defecto de `designs.ts` y control segmentado en «Apariencia»; verificar con pruebas de importación que un diseño sin `finish` se lee como `'flat'` y que se exporta e importa sin pérdida
- [ ] 7.2 Dibujar en `scoreboard-svg.ts` el brillo, el filete y los nombres en mayúsculas de D8 en los dos formatos; verificar con pruebas que con `'flat'` el SVG es idéntico al actual (`npm run fixtures` sin cambios) y que los nombres largos siguen ajustándose
- [ ] 7.3 Prueba de Vitest que dibuja marcador, portada y alineación en todas las combinaciones de formato, acabado y elementos visibles y comprueba que solo usan los elementos y atributos de `safe_svg.py`; verificar que falla si se añade un `<linearGradient>`
- [ ] 7.4 Generar con el `.exe` un vídeo con acabado televisivo y comparar con la vista previa en `svg-comparison`; abrir su ZIP en la v1.2.1 y comprobar que se ve plano; verificar con `pytest` y `smoke-test.ps1`

## 8. Validación completa

- [ ] 8.1 Pasar `npm test`, `npm run lint` y `npm run build` en `web/` y `pytest` en `renderer/`
- [ ] 8.2 Regenerar el `.exe` con `build.ps1` y `smoke-test.ps1`; recorrer en claro y oscuro todas las pantallas a 375 y 1280 px y en el `.exe`, sin desplazamiento horizontal
- [ ] 8.3 Comprobar que `docs/documento-funcional.md`, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md` describen el nuevo aspecto
- [ ] 8.4 Enseñar el resultado a la persona usuaria y recoger los ajustes; no seguir al grupo 9 sin su ok final

## 9. Capturas (solo tras el ok final)

- [ ] 9.1 Rehacer todas las capturas de `docs/capturas/` (web, `.exe` y vídeo) con el nuevo aspecto, siguiendo `docs/desarrollo.md`; verificar que no queda ninguna con el aspecto anterior y que cada una sigue enlazada desde la documentación

## Workflow follow-up

- Crear una incidencia por grupo, con su modelo en el título.
- Archivar el cambio cuando estén todas fusionadas.
- Publicar la `1.3.0` cuando la persona usuaria lo pida.
