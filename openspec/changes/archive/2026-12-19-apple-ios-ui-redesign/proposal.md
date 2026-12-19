# Proposal

## Why

La interfaz de `web/` resulta plana y genérica: cajas con borde gris alrededor de todo, poca jerarquía entre lo principal y lo secundario, un único tono pizarra y controles pequeños para anotar con el dedo durante un partido. Dentro del `.exe` (WebView2 abierto por `pywebview`) tampoco parece una aplicación de escritorio, sino una página web dentro de una ventana.

## What Changes

- **Sistema de diseño propio en CSS puro**, sin frameworks ni dependencias nuevas: variables de diseño (`tokens.css`), base común (`reset.css`) y componentes (`components.css`) en `web/src/styles/`, con estética de aplicación nativa de Apple (Apple Sports, Final Cut Pro).
- **Modo claro y oscuro** según el sistema operativo; el oscuro, con negro puro, es el de referencia para el pabellón y la cabina.
- **Jerarquía sin bordes**: superficies sobre fondo, sombras suaves y divisores finos; el color de acento queda solo para lo que se puede pulsar o está seleccionado.
- **Componentes nativos**: listas agrupadas estilo «Ajustes», interruptores, controles segmentados, barras translúcidas, diálogos como hojas y respuesta táctil al pulsar.
- **Rediseño de todas las pantallas** de la web y del `.exe`: cabecera y navegación, portada, partidos disputados, secciones de un proyecto, anotar, seguir y vídeo.
- **Escenario de vista previa** del marcador, oscuro y con cuadrícula de transparencia, con una píldora que indica si el partido está en directo o es local.
- **Barra de estado inferior** discreta: guardado del proyecto y, en el `.exe`, estado de la generación del vídeo.
- **Acabado televisivo opcional del marcador SVG**: brillo superior y filete interior fino, dibujados solo con los elementos que ya acepta el renderer.
- **Pruebas desacopladas del aspecto**: las pruebas de interfaz localizan los elementos por rol, atributos ARIA o `data-testid`, nunca por clases de presentación.

## Capabilities

### New Capabilities
- `interface-design`: aspecto común de la web y del `.exe` (temas, jerarquía, controles táctiles, diálogos, barra de estado, escenario de vista previa y cómo se localizan los elementos en las pruebas).

### Modified Capabilities
- `scoreboard-designer`: la apariencia admite elegir el acabado plano o televisivo.
- `transparent-overlay-generation`: el dibujo del marcador se limita a lo que acepta el renderer, para que navegador y `.exe` coincidan.

## Impact

- **Afecta:** `web/src/styles/` (se sustituyen las hojas actuales), el marcado DOM de `web/src/app/` y `web/src/components/` (clases, roles y atributos ARIA), `web/src/domain/scoreboard-svg.ts` (acabado televisivo), el diseño por defecto de `web/src/domain/designs.ts`, `web/index.html` (`color-scheme`), la documentación y todas las capturas de `docs/capturas/`.
- **No cambia:** la lógica de dominio, el enrutado por `#hash`, el almacenamiento (IndexedDB y archivos del `.exe`), la versión 3 del paquete del proyecto, la API de Vercel y Upstash, el puente de `pywebview`, `safe_svg.py`, `rasterizer.py` ni la composición con FFmpeg.
- **Única ampliación del formato:** el campo opcional `finish` del diseño (`'flat'` o `'broadcast'`). Si falta, vale `'flat'`, como ya se hizo con `previousSets`: los proyectos y paquetes existentes se ven y se generan igual, sin migración ni cambio de versión de esquema.
- **Sin cambios en `renderer/`** salvo regenerar el `.exe` y, si hiciera falta, nuevas muestras en sus pruebas del rasterizado.
