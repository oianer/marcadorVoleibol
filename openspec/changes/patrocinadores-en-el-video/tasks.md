# Tasks

Cada grupo es una incidencia y un PR. Todo el cambio depende de `portada-personalizable` fusionado (módulo común de arrastre, capas y versión del paquete). Los grupos 2 y 3 dependen del 1; el 4 del 2 y el 3. Todo PR que cambie algo visible actualiza `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`, con sus capturas.

## 1. [SONNET] Biblioteca de patrocinadores

- [x] 1.1 `Sponsor` y almacén `sponsor-store` aparte de los proyectos (S1); alta, edición y baja con la validación de logos de `logo-loader.ts`. Pruebas del almacén y de nombre vacío, logo falso y SVG con script
- [x] 1.2 Exportar e importar la biblioteca (`*.patrocinadores.zip`), con «Sustituir» / «Conservar los dos» para nombres repetidos y rechazo de archivos no válidos (S1). Pruebas de ida y vuelta y de archivos dañados
- [x] 1.3 Pantalla de la biblioteca desde el menú de la portada de la aplicación (S6), con aviso de cuántos proyectos usan uno al quitarlo; claro y oscuro, vertical y horizontal, teclado
- [x] 1.4 Documentación: la biblioteca en `documento-funcional.md` y `guia-de-uso.md`; «Han desaparecido los patrocinadores» en `problemas-frecuentes.md`; captura de la biblioteca
- [x] 1.5 `npm test`, `npm run lint` y `npm run build` en `web/`

## 2. [OPUS] Piezas: modelo, apariciones y dibujo

- [x] 2.1 `sponsors` (copias) y `sponsorPieces` en `project.ts` con los seis tipos (S2) y máximo de 8; documentar en `docs/formato-proyecto.md`
- [x] 2.2 `sponsorAppearances` (S3): ventanas, carrusel por turnos, cortinilla por turnos, pausas desde la cronología (eventos movidos y sin tiempo), hueco de la portada encima y recorte al final. Pruebas con los escenarios de `sponsor-overlays`
- [x] 2.3 Avisos de solape entre piezas y con la caja del marcador. Pruebas
- [x] 2.4 Dibujo SVG de cada estado de cada pieza, de la tira de la barra y de la pantalla final, con la tipografía y los colores del diseño. Pruebas de SVG como las de `presentation-svg.test.ts`
- [x] 2.5 Paquete: `assets/sponsors/`, `sponsorPieces` y `timeline.json` con `sponsors` y `closing`; `packageVersion` con la condición de piezas (S5); «Actualizar desde la biblioteca» y «Añadir a la biblioteca» al importar. Pruebas de ida y vuelta y de versión
- [x] 2.6 `npm test`, `npm run lint` y `npm run build` en `web/`

## 3. [OPUS] Piezas en el renderer

- [ ] 3.1 Leer `sponsors` y `closing` del paquete en `project_package.py`. Pruebas con paquetes válidos y manipulados
- [ ] 3.2 Una entrada `ffconcat` por pieza estática con fundidos de imágenes reutilizadas, colocada como el marcador (S4); el número de imágenes no depende de la duración. Pruebas en `test_overlay.py`
- [ ] 3.3 Barra de desplazamiento con `loop` y `overlay` de `x` en función del tiempo, velocidad en anchos de vídeo por segundo, `enable` por horario. Prueba de posición a 720p y 2160p
- [ ] 3.4 Pantalla final con `concat` tras la grabación; audio copiado si es compatible y rellenado con silencio si ya se recodificaba; duración contada en el peso máximo. Pruebas en `test_end_to_end.py` de duración, fotogramas y sincronía
- [ ] 3.5 Orden de capas (piezas, marcador, portada) y desplazamiento con pantallas antes. Prueba de extremo a extremo con todas las piezas en un vídeo corto a 25, 29,97 y frecuencia variable
- [ ] 3.6 `pytest`, `ruff` y CI de `renderer/`

## 4. [SONNET] Pantalla «Patrocinadores» del proyecto y portada

- [ ] 4.1 Ruta y entrada en el menú del proyecto; «Del proyecto» (elegir, ordenar y «Actualizar desde la biblioteca», con `newerInLibrary` y `updateFromLibrary`) y «Piezas» (añadir, opciones en plegados, quitar) (S6)
- [ ] 4.2 Vista previa sobre un fotograma con el marcador, barra de tiempo, barra de desplazamiento animada, arrastre de las piezas posicionables y avisos de solape
- [ ] 4.3 «Añadir › Patrocinador» en el editor de la portada, que lo añade a los del proyecto
- [ ] 4.4 Aviso en «Vídeo» si hay barra siempre visible y peso máximo
- [ ] 4.5 Accesibilidad, claro y oscuro, vertical y horizontal
- [ ] 4.6 Verificar en el `.exe` de desarrollo: un vídeo corto con logo fijo, carrusel, barra a intervalos, pausas y pantalla final; comparar fotogramas con la vista previa
- [ ] 4.7 Documentación: la pantalla en `documento-funcional.md` y `guia-de-uso.md` (cómo montar los patrocinadores de un torneo); capturas de la pantalla y de un fotograma del vídeo con piezas
- [ ] 4.8 `npm test`, `npm run lint` y `npm run build` en `web/`

## Workflow follow-up

- Regenerar el `.exe` (`build.ps1` y `smoke-test.ps1`) tras fusionar el grupo 4.
- Archivar después de `portada-personalizable`, porque añade un requisito a `cover-editor`.
