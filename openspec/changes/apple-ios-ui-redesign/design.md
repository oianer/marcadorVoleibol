# Design

## Context

La interfaz de `web/` es la misma en el navegador (`marcador.rotamos.es`) y en el `.exe`, donde `pywebview` la abre en WebView2 (Chromium) desde `127.0.0.1`; `AppContext` las distingue. Hoy:

- **Estilos:** once hojas en `web/src/styles/` (`base.css`, `design.css`, `follow.css`, `live.css`, `player.css`, `scoreboard.css`, `teams.css`, `timeline.css`, `video.css`, `save-warning.css`, `fonts.css`), unas 1.900 líneas. Solo tema oscuro (`color-scheme: dark`), fondo pizarra `#0f172a`, acento ámbar `#f59e0b`, bordes `1px solid var(--border)` en tarjetas, campos y tablas.
- **Marcado:** el DOM se construye con `element()` (`components/element.ts`); las vistas viven en `app/` y los componentes en `components/`. Los diálogos ya usan `<dialog>` con `showModal()` (`choice-dialog`, `confirm-dialog`, `event-dialog`, `import-scoreboard-dialog`, `sync-dialog`).
- **Pruebas:** Vitest corre en entorno `node`, sin `jsdom` ni `happy-dom`. Ninguna prueba recorre el DOM ni selecciona por clase: todas son de dominio, servicios, almacenamiento, importación y del texto SVG generado.
- **SVG del marcador:** lo dibuja `domain/scoreboard-svg.ts` con `svg`, `g`, `rect`, `text` e `image`. El `.exe` lo valida con `safe_svg.py` antes de pasarlo a `resvg_py`: solo admite esos cinco elementos, una lista cerrada de atributos (sin `id`, `offset`, `stop-color`, `letter-spacing`, `filter`…) y rechaza cualquier valor con `url(`. Por tanto **no se pueden usar `<defs>`, `<linearGradient>` ni `fill="url(#…)"`** sin cambiar el validador.
- **Tipografías:** Inter, Oswald, Barlow Condensed y Rajdhani (400 y 700) en `fonts/`, cargadas por `fonts.css`. El usuario elige la del marcador en cada diseño.

Ver proposal.md.

## Goals / Non-Goals

**Goals:**
- Un sistema de diseño propio en CSS puro, reutilizable por todas las pantallas, con modo claro y oscuro.
- Aspecto de aplicación nativa de Apple en web y `.exe`, idéntico en ambos.
- Controles grandes y fiables para anotar durante un partido.
- Un acabado televisivo opcional del marcador que el `.exe` genere igual que la vista previa.
- Que el aspecto pueda cambiar sin romper pruebas.

**Non-Goals:**
- Cambiar la lógica de dominio, las reglas, el enrutado, el almacenamiento, la API ni el pipeline `resvg_py` + FFmpeg.
- Añadir frameworks de CSS o de componentes, preprocesadores o dependencias de ejecución.
- Cambiar `safe_svg.py` o `rasterizer.py`.
- Un selector manual de tema (hoy no existe; se sigue al sistema).
- Cambiar textos o el orden de las pantallas más allá de lo que exija el nuevo aspecto.

## Decisions

### D1. Arquitectura CSS sin frameworks

Tres hojas nuevas, importadas en este orden desde `main.ts`, antes que las de cada pantalla:

| Hoja | Contenido |
|---|---|
| `tokens.css` | Solo variables en `:root`, en claro y oscuro. |
| `reset.css` | `box-sizing`, márgenes, tipografía base, `[hidden]`, `.visually-hidden`, foco visible, barras de desplazamiento y reglas para WebView2. |
| `components.css` | Componentes reutilizables (D4). |

`fonts.css` se mantiene. Las hojas por pantalla (`live.css`, `design.css`…) se conservan como capa de disposición y solo pueden usar variables de `tokens.css`: ningún color, radio ni sombra escrito a mano. `base.css` se vacía en las otras tres y desaparece. Sin `@layer` ni anidamiento para no depender de versiones de WebView2 concretas; el orden de importación fija la cascada.

### D2. Variables de diseño

| Variable | Claro | Oscuro |
|---|---|---|
| `--bg-canvas` (fondo agrupado) | `#F2F2F7` | `#000000` |
| `--bg-surface` (tarjetas) | `#FFFFFF` | `#1C1C1E` |
| `--bg-surface-secondary` (campos, segmentados, filas pulsadas) | `#E5E5EA` | `#2C2C2E` |
| `--bg-glass` (barras translúcidas) | `rgba(255, 255, 255, 0.72)` | `rgba(28, 28, 30, 0.75)` |
| `--text-primary` | `#000000` | `#FFFFFF` |
| `--text-secondary` | `rgba(60, 60, 67, 0.60)` | `rgba(235, 235, 245, 0.60)` |
| `--text-tertiary` | `rgba(60, 60, 67, 0.30)` | `rgba(235, 235, 245, 0.30)` |
| `--separator` | `rgba(60, 60, 67, 0.12)` | `rgba(84, 84, 88, 0.35)` |
| `--accent` | `#2C6BC9` | `#4A8BE0` |
| `--status-live` | `#FF3B30` | `#FF453A` |
| `--status-success` | `#34C759` | `#30D158` |
| `--status-warning` | `#FF9500` | `#FF9F0A` |
| `--shadow-card` | `0 1px 2px rgba(0,0,0,.04), 0 4px 16px rgba(0,0,0,.06)` | `none` (en negro la separación la da la superficie) |

Comunes: `--radius-card: 18px`, `--radius-control: 11px`, `--radius-pill: 9999px`, `--spring-transition: 320ms cubic-bezier(0.34, 1.36, 0.64, 1)`, `--ease-out: 200ms cubic-bezier(0.25, 0.1, 0.25, 1)`, `--tap-min: 44px`, `--hairline: 0.5px` y una escala de espaciado `--space-1…6` (4, 8, 12, 16, 24, 32 px).

**Tema:** `:root` declara `color-scheme: light dark` y los valores claros; `@media (prefers-color-scheme: dark)` redefine los oscuros. WebView2 sigue el tema de Windows, así que el `.exe` y el navegador en el mismo equipo se ven igual. El escenario de vista previa (D6) es siempre oscuro (`color-scheme: dark` en su contenedor). Anotar y seguir también lo eran; desde `live-scoring-console-v2` (su D5) son claras por defecto, con un botón para pasarlas a oscuro.

**Marca:** el acento pasa del ámbar a un azul sobrio, menos saturado que el del sistema (`#007AFF`), que en los botones grandes resultaba demasiado eléctrico. El logotipo de Rotamos se mantiene sobre su círculo claro. En la portada, «Anotar un partido en directo» es el botón relleno de acento y «Seguir un partido» el tintado (acento al 15 %), lo que mantiene dos colores distintos y armónicos con el de anotar como el que más destaca.

**`prefers-reduced-motion`:** anula escalas, muelles y desenfoques animados; deja solo cambios de opacidad.

### D3. Jerarquía visual sin ruido

- **Sin bordes de 1 px en tarjetas, paneles ni tablas.** La separación es por contraste `--bg-canvas` / `--bg-surface`, `--shadow-card` en claro y divisores internos de `--hairline` en `--separator`, sangrados desde el inicio del texto (no desde el borde de la tarjeta). Los campos de texto usan `--bg-surface-secondary` sin borde y un anillo de acento de 3 px al enfocar.
- **Acento solo interactivo:** enlaces, botones principales, interruptores activos, segmento seleccionado y foco. Los títulos, iconos decorativos y cifras no lo usan. Los colores de equipo siguen siendo los del proyecto.
- **Tipografía de la interfaz:** `-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", system-ui, sans-serif`, con `-webkit-font-smoothing: antialiased`. En Windows, web y `.exe` caen en Inter, que ya se sirve desde `fonts/`, así que se ven igual. Títulos grandes en 700 con `letter-spacing: -0.02em`; cuerpo 17 px; notas 13 px en `--text-secondary`.
- **Cifras tabulares obligatorias:** `font-variant-numeric: tabular-nums` en puntos, sets, tiempos de la cronología, cuentas atrás, duraciones y contadores, mediante la clase utilitaria `.numeric` y en los componentes que las muestran.
- **Geometría concéntrica:** contenedores 18 px, controles e inputs 11 px dentro de ellos, etiquetas y píldoras 9999 px. Un control pegado al borde de una tarjeta usa `radio tarjeta − margen`.

### D4. Componentes (`components.css`)

Cada componente se apoya en un elemento HTML nativo con su rol: el aspecto nunca sustituye a la semántica.

| Componente | Marcado | Notas |
|---|---|---|
| Lista agrupada `.ios-list` / `.ios-row` | `<ul>`/`<li>` o `<fieldset>` con filas `<label>` | Etiqueta a la izquierda y control o valor a la derecha; divisor sangrado entre filas; título de grupo en versalitas de 13 px fuera de la tarjeta y nota al pie en `--text-secondary`. Sustituye a los formularios de equipos, sets, diseño, vídeo y anotar. |
| Interruptor `.ios-switch` | `<input type="checkbox" role="switch">` | Solo CSS (`appearance: none` y `::before` como mando), 51×31 px, transición `--spring-transition`. Sustituye a las casillas de mostrar u ocultar, colores de equipo, portada y alineación. |
| Control segmentado `.ios-segmented` | `<fieldset>` con `<input type="radio">` y `<label>` | Cápsula en `--bg-surface-secondary`; el seleccionado se eleva con `--bg-surface` y sombra. El indicador se mueve con `:has(:checked)` y una variable de posición; sin JS añadido. Para formato del marcador, nombre que se muestra, calidad de vídeo, mejor de 3/5 y filtros de la cronología. |
| Botones `.button` | `<button>` | Variantes `--filled` (acento), `--tinted`, `--plain` y `--destructive`. Altura mínima `--tap-min`; `:active { transform: scale(0.97) }`. |
| Barra translúcida `.glass-bar` | `<header>`, `<nav>` y la barra de estado | `background: var(--bg-glass)`; `backdrop-filter: blur(20px) saturate(180%)`; divisor inferior de `--hairline`. `position: sticky` arriba. |
| Barra de estado `.status-bar` | `<footer role="status">` | Fija abajo, 28 px, texto de 12 px en `--text-secondary`. Ver D7. |
| Hojas `<dialog>` | Los cinco diálogos actuales | `::backdrop` con `rgba(0,0,0,.35)` y `backdrop-filter: blur(8px)`; radio `--radius-card`; entrada con opacidad y traslación de 16 px. En menos de 600 px de ancho, la hoja se ancla abajo y ocupa el ancho. Los botones van abajo: confirmar a la derecha, cancelar a la izquierda, destructivos en rojo. |
| Píldora `.pill` | `<span>` | Para «EN DIRECTO», «LOCAL», estados de eventos y avisos de la cronología. |

**Ergonomía de aplicación** (`reset.css`): `user-select: none` en botones, navegación, barras, segmentados, filas de lista y el marcador de anotar; se mantienen seleccionables los `input`, `textarea`, los enlaces y códigos de partido, las rutas de archivo y el texto de los avisos. `-webkit-tap-highlight-color: transparent`. Barras de desplazamiento finas (`scrollbar-width: thin`, `scrollbar-color: var(--text-tertiary) transparent`). `cursor: default` en controles, no la mano, como en una aplicación de escritorio; los enlaces conservan la mano. Foco visible solo con teclado (`:focus-visible`).

### D5. Shell principal

- Cabecera `.glass-bar` fija con el logotipo y «Marcador» a la izquierda (enlace a la portada, como exige `app-home`), el nombre del proyecto y sus acciones a la derecha.
- La navegación de secciones de un proyecto pasa a un control segmentado desplazable en horizontal bajo el título del proyecto, con la sección actual marcada con `aria-current="page"`. Sigue siendo una lista de enlaces `#/proyecto/<id>/<sección>`: el enrutado no cambia.
- Contenido en `--bg-canvas`, ancho máximo 60 rem en formularios y 80 rem en «Marcador», «Cronología» y «Diseño», que necesitan espacio para el vídeo.
- Anotar y seguir siguen sin cabecera (`app-home`), con su enlace propio a la portada.

### D6. Consola del marcador y escenario de vista previa

> El tema y la disposición de la pantalla de anotar los sustituye `live-scoring-console-v2` (D5, D6 y D7). El escenario sigue como se describe aquí.

- **Escenario** (`.stage`): contenedor de la vista previa del diseño, del reproductor de «Marcador» y de la presentación. Fondo `#111113`, cuadrícula de transparencia de 16 px en `#1A1A1D` dibujada con `background-image: conic-gradient(...)`, radio `--radius-card`. Encima, a la izquierda, una píldora flotante translúcida: «EN DIRECTO» con punto `--status-live` cuando el proyecto procede de un partido en directo que sigue abierto en la nube, y «LOCAL» en el resto de casos. La píldora indica de dónde viene el partido, no el envío: respeta que, mientras el envío funcione, no se muestre aviso sobre él (`live-scoring`).
- **Pantalla de anotar** (móvil en horizontal, `live-scoring`): una zona por equipo que ocupa la mitad de la pantalla, con su color, el nombre en 700 y los puntos a gran tamaño en cifras tabulares; toda la zona es el botón de sumar punto, con `:active` a escala 0,97 y respuesta inmediata (sin esperar a la red, como ya hace `LiveMatchKeeper`). Deshacer, tiempo muerto y saque, en una barra inferior de botones de al menos 44 px, separados entre sí al menos 8 px para evitar toques erróneos.
- **«Marcador» del `.exe`**: los botones de punto de cada equipo, deshacer y corregir en una consola bajo el escenario, con el mismo tratamiento.

### D7. Barra de estado inferior

Solo muestra lo que la interfaz ya sabe, sin añadir llamadas al puente de Python ni a la API:

- En las pantallas de un proyecto: si está guardado o si no se puede guardar (lo que hoy muestra `save-warning`, que pasa a vivir aquí).
- En el `.exe`: el estado de la generación del vídeo que ya consulta `videoStatus()` («Generando vídeo… 42 %», «Vídeo terminado»), visible desde cualquier sección mientras dura, y la versión.
- En anotar: el estado de envío que ya muestra `syncLabel`, con las mismas reglas de cuándo se avisa.

No se muestra un estado del motor `resvg`/FFmpeg aparte: el `.exe` no ofrece hoy esa consulta y sus fallos ya llegan como errores de `prepareVideo`. Añadirla sería un cambio de `renderer/`, fuera de alcance.

### D8. Acabado televisivo del marcador SVG

- Nuevo campo opcional del diseño `finish: 'flat' | 'broadcast'`, elegido con un control segmentado en «Apariencia». Si falta, vale `'flat'` y el SVG es idéntico byte a byte al actual: no cambia ningún vídeo ya generado ni las muestras de `fixtures`. Los diseños nuevos se crean con `'broadcast'`. Sin cambio de versión de esquema; el analizador lo trata como `previousSets`.
- Con `'broadcast'`, por cada placa de fondo (`rect` de fondo y celdas de equipo):
  - **Brillo superior:** un `rect` blanco encima de la mitad superior, con `opacity` 0,08, y otro negro en la inferior con `opacity` 0,10. Sustituye al degradado lineal, que `safe_svg.py` rechaza (`<defs>`, `<linearGradient>`, `<stop>` y `url(` no están admitidos).
  - **Filete interior:** un `rect` sin relleno (`fill="none"`), sangrado 0,5 px, con `stroke` blanco, `stroke-width` 0,5 y `opacity` 0,18.
  - **Nombres en mayúsculas**, cambiando el texto con `toLocaleUpperCase('es')` antes de medirlo y ajustarlo; no se usa `letter-spacing`, que el validador no admite.
- La tipografía sigue siendo la que elija el usuario (D3 no la impone al marcador). Los puntos ya se centran cada uno en su celda, así que no bailan aunque la fuente no tenga cifras tabulares.
- **Restricción:** `scoreboard-svg.ts` solo puede emitir `svg`, `g`, `rect`, `text` e `image` con los atributos de la lista de `safe_svg.py`. Una prueba de Vitest lo comprueba sobre los dos formatos y los dos acabados.
- **Alternativa descartada:** ampliar `safe_svg.py` con `<linearGradient>` y referencias locales `url(#id)`. Daría un degradado continuo, pero abre el validador, que es la barrera de seguridad del `.exe` (D9 del cambio v1), y obliga a cambiar `renderer/`.

### D9. Pruebas desacopladas del aspecto

- Las pruebas que recorran el DOM MUST localizar elementos por rol y nombre accesible, por atributos `aria-*` o, si no hay otro modo, por `data-testid`. Las clases (`.ios-row`, `.button--filled`…) son de presentación y pueden cambiar en cualquier momento.
- Hoy no hay pruebas de DOM, así que no hay nada que migrar. El cambio no añade `jsdom` ni `happy-dom`: la regla es para las que se escriban después.
- Lo que sí se hace: los controles que cambian de aspecto conservan o ganan su semántica (`role="switch"`, `<fieldset>` con `<legend>` en segmentados, `aria-current`, `aria-expanded`, `aria-pressed` en los botones de punto), para que las pruebas futuras y los lectores de pantalla los encuentren igual.
- Las pruebas del SVG siguen comparando el texto generado; la de la lista blanca (D8) es nueva.

### D10. Orden de trabajo

Primero tokens, base y componentes sin tocar pantallas (todo sigue funcionando con las hojas antiguas); después el shell; después pantalla a pantalla, quitando su hoja antigua al terminarla; el SVG va aparte porque afecta al vídeo generado. Cada grupo de `tasks.md` es una incidencia y un PR. Las capturas se rehacen todas al final, tras el ok final de la persona usuaria.

## Risks / Trade-offs

- [`backdrop-filter` cuesta en equipos modestos y sobre el vídeo] → Solo en cabecera, barra de estado y `::backdrop`; nunca sobre el reproductor en marcha. Con `prefers-reduced-transparency` o sin soporte (`@supports not (backdrop-filter: blur(1px))`), `--bg-glass` pasa a opaco.
- [El modo claro puede salir peor revisado que el oscuro] → Revisar a mano las pantallas principales en los dos modos en cada PR; las capturas en ambos modos van en el grupo 9.
- [Cambiar el acento ámbar por el azul altera la imagen de Rotamos] → Se decide aquí; el logotipo y su círculo no cambian. Si se prefiere conservar el ámbar, basta con cambiar `--accent` en `tokens.css`.
- [Rehacer las 85 capturas de `docs/capturas/`] → Por decisión de la persona usuaria, no se rehacen pantalla a pantalla: se hacen todas juntas al final (grupo 9), solo tras su ok final. Mientras tanto, la documentación escrita sí se actualiza en cada PR y las capturas muestran el aspecto anterior.
- [Interruptores y segmentados sobre inputs nativos se ven distintos en Chromium según versión] → `appearance: none` y dibujo completo en CSS; WebView2 y los navegadores actuales comparten motor.
- [El acabado televisivo con capas semitransparentes difiere algo del degradado continuo] → Es el precio de no tocar el validador; se valida con `svg-comparison` y el `.exe`.
- [Un ZIP con `finish` abierto en una versión anterior] → `object()` de `project-parser.ts` solo lee los campos que conoce, así que la versión anterior lo abre y lo dibuja plano. Se comprueba con un ZIP real en la tarea 7.4.

## Migration Plan

Sin migración de datos: `finish` es opcional y su ausencia conserva el aspecto actual. Los grupos se fusionan en orden; entre uno y otro, la aplicación mezcla pantallas nuevas y antiguas, todas funcionales. Se publica una versión menor (`1.3.0`) cuando estén todos.

## Open Questions

Ninguna. Resueltas al revisar la propuesta: el acento es azul (D2; se suavizó al ver la portada en la #146) y los diseños nuevos nacen con acabado `'broadcast'` (D8).
