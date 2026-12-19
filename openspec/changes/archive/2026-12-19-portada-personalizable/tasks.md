# Tasks

Cada grupo es una incidencia y un PR, y depende del anterior. Todo PR que cambie algo visible actualiza `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`, con sus capturas.

## 1. [OPUS] Modelo de la portada y dibujo por elementos

- [x] 1.1 `CoverDesign`, `CoverElement` y `CoverBackground` en `project.ts` (P1); `cover.design` opcional; documentarlo en `docs/formato-proyecto.md`. Verificar con `npm run lint` que todo compila
- [x] 1.2 Plantillas puras «Clásica», «Cara a cara» y «Franja inferior» que devuelven elementos; «Clásica» con el mismo apilado de hoy. Prueba de oro: el SVG de la clásica sin tocar es idéntico al actual en los proyectos de `presentation-svg.test.ts`
- [x] 1.3 `drawCover` dibuja elementos en orden de capas, con datos vacíos sin hueco, textos que se reducen hasta caber, cajas dentro de la portada, fondo (color, degradado, imagen, transparente) y velo (P3). Pruebas de cada tipo de elemento, de ocultar, de capas y de cada fondo
- [x] 1.4 Recursos de imagen de la portada: carga con el cargador de escudos a lado 1920, guardado en el proyecto y en `assets/cover/` al exportar e importar, borrado al dejar de usarse (P2). Pruebas de ida y vuelta del paquete y de SVG con script
- [x] 1.5 `packageVersion` como máximo de lo usado: 3, 4 amistoso, 5 con `cover.design` (P5); `SCHEMA_VERSION` en la web. Pruebas de los escenarios de «Versión de esquema»
- [x] 1.6 `npm test`, `npm run lint` y `npm run build` en `web/`

## 2. [OPUS] Portada antes y encima del vídeo en el renderer

- [x] 2.1 `layers` en `TimelineFile` y hueco del marcador mientras la portada está encima (P4). Pruebas en la web de la línea de tiempo: el marcador desaparece y vuelve con el estado de ese momento
- [x] 2.2 Renderer: leer la versión 5, `layers` y `assets/cover/`; rasterizar capas encajadas sin relleno; pantallas transparentes antes de la grabación sin tapar el primer fotograma (P3). Pruebas en `test_project_package.py` y `test_intro.py`
- [x] 2.3 Filtro de composición con capas: `loop`, `fade` de alfa y `enable` tras el marcador; desplazadas si hay alineación antes. Pruebas en `test_overlay.py` y `test_end_to_end.py`: duración y fotogramas iguales al original con solo portada encima, audio copiado sin recodificar, portada visible de 00:40 a 00:48 y a 25, 29,97 y frecuencia variable
- [x] 2.4 Aviso antes de generar si la portada encima pasa del final de la grabación. Prueba en la web
- [x] 2.5 `pytest`, `ruff`, `npm test`, `npm run lint` y `npm run build`; verificar con el `.exe` de desarrollo un vídeo corto con portada encima y otro con alineación más portada encima

## 3. [SONNET] Editor de la portada

- [x] 3.1 Extraer de `design-preview.ts` el arrastre con punteros, flechas y guías a un módulo común y usarlo en el diseñador sin cambiar su comportamiento. Las pruebas actuales del diseñador siguen pasando
- [x] 3.2 Vista previa editable: seleccionar con clic o tabulador, mover arrastrando y con flechas (0,5 % y 5 % con `Mayús`), guías de centrado, tirador de tamaño que conserva proporción en imágenes y escudos (P6). Pruebas de componentes
- [x] 3.3 Paneles plegados: «Plantilla» con «Restablecer», «Fondo» (color, degradado, imagen, primer fotograma, velo), «Mostrar», «Elemento seleccionado» (tamaño, alineación, color, opacidad, tipografía, «Traer delante», «Enviar atrás», «Quitar») y «Añadir» (texto, imagen) con errores de imagen explicados
- [x] 3.4 «Antes del vídeo» / «Encima del vídeo» con el momento de inicio; con vídeo, la vista previa sobre ese fotograma; sin vídeo, el aviso del primer fotograma
- [x] 3.5 Accesibilidad (nombres de las acciones, foco, teclado), claro y oscuro, vertical y horizontal
- [x] 3.6 Verificar a mano en el navegador y en el `.exe`: mover, añadir el cartel y un texto, cambiar de plantilla y generar un vídeo corto que coincida con la vista previa
- [x] 3.7 Documentación: la portada en `documento-funcional.md` y `guia-de-uso.md`; capturas nuevas del editor con plantilla «Cara a cara» y de una portada encima del vídeo
- [x] 3.8 `npm test`, `npm run lint` y `npm run build` en `web/`

## Workflow follow-up

- Regenerar el `.exe` (`build.ps1` y `smoke-test.ps1`) tras fusionar el grupo 3.
- Archivar el cambio cuando estén las tres incidencias cerradas.
