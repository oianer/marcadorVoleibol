# Design

## Context

- `LiveMatch` (`web/src/domain/live-match.ts`) es un registro de eventos con `teams`, `bestOf` y `firstServe`; las reglas salen siempre de `defaultSetRules(bestOf)` (`liveLog`). Las reglas de cada set ya jugado o en juego viven en el `payload` de su `set_start` («al empezar un set prevalece su `set_start`», `project.ts`).
- `undoLast` quita el último evento (o el `set_start` y el punto que lo abrió, si fueron un solo toque). No hay rehacer.
- La nube guarda `CloudMatch` (`toCloudMatch`), que el servidor valida con `parseCloudMatch` (`web/src/import/project-parser.ts`) y compila a `api/_lib/server.mjs`. Sus pruebas fijan las claves exactas (`live-api.test.ts`).
- `live-view.ts`: cada zona es un único `<button>` con nombre, puntos, marcas y saque; el tiempo muerto va debajo; la barra inferior lleva «Deshacer» y, según la fase, «Saca X · Cambiar», «Cerrar set», «¿Quién saca?» o «Volver». La raíz lleva `.theme-dark` y `live.css` fuerza el fondo negro con `:root:has(main.live-main)`. `follow-view.ts` hace lo mismo y ya pinta los resultados por set al terminar (`bottom`).
- El cambio `apple-ios-ui-redesign` sigue activo (faltan la #150 y la #151); su D6 y su requisito «Modo claro y oscuro» dicen que anotar y seguir son siempre oscuros.

## Goals / Non-Goals

**Goals:**
- Pantalla de anotar usable en horizontal y en vertical, sin desplazarse, en un móvil de 360 × 640 px y mayores.
- Reglas, nombres y colores editables durante el partido sin romper los partidos ya guardados en la nube ni el `.exe` que los importa.

**Non-Goals:**
- Estadísticas del partido (cambio posterior; la persona usuaria enviará una captura). El resumen final no reserva aún el botón.
- Cambiar el formato del proyecto de escritorio o `renderer/`.
- Deshacer o rehacer cambios de ajustes: no son eventos.

## Decisions

### D1. Reglas en el partido y en el `set_start` en curso

`LiveMatch` gana `rules: MatchRules` (el mismo tipo que el proyecto) y `liveLog` las usa en lugar de `defaultSetRules`. `bestOf` se mantiene, igual a `rules.bestOf`, para que una versión anterior de seguir que siga en la caché del navegador pueda leer el partido.

Cambiar las reglas desde los ajustes:
- Actualiza `rules` (el formato, con `withBestOf`, que ya conserva lo puesto).
- Reescribe el `payload` del `set_start` del set en curso con las reglas de su posición (`targetPoints`, `minLead`, `maxTimeouts`), sin tocar su hora, su marcador ni su saque. Si hay un set cerrado y el siguiente no ha empezado, no hay nada que reescribir: lo usará `proposeSet` al empezar.
- No toca los `set_start` de los sets cerrados.
- No se ofrece un formato en el que algún equipo ya tenga los sets para ganar (`setsToWin`).
- **Meta ya superada.** El marcador se recalcula desde los eventos, así que con la meta nueva el set en curso puede quedar ganado antes de su último punto (22-18 a 21 puntos: ganado en 21-17, y lo siguiente no cuenta). `rulesOvershoot` lo detecta y la vista pregunta qué hacer (decisión de la persona usuaria): `keep` mantiene el marcador anotado añadiendo una `score_correction` con la hora del cambio, que se deshace como cualquier evento (en la cronología del `.exe`, los puntos posteriores al 21-17 aparecen sin efecto); `correct` quita los eventos del set posteriores al punto que lo gana con la meta nueva.

Alternativa descartada: un evento nuevo `rules_change`. Obligaría a tocar el analizador del proyecto, la cronología, la descripción de eventos y el cálculo del estado en web y `.exe` para algo que en la práctica es una corrección.

### D2. Compatibilidad en la nube

`toCloudMatch` añade `rules`. `parseCloudMatch` acepta `rules` opcional: si falta, `defaultSetRules(bestOf)`; si está, valida lo mismo que el proyecto (`bestOf` igual al del partido, un elemento por set, enteros positivos y `minLead` ≥ 1). `fromCloudRecord` y la lectura de IndexedDB aplican el mismo valor por defecto a los partidos guardados antes. Se regenera `api/_lib/server.mjs` y se actualiza la prueba de claves.

`live-import.ts` pasa `match.rules` al proyecto en lugar de `defaultSetRules`.

### D3. Rehacer, solo en el dispositivo

`LiveMatch` gana `redo: readonly (readonly MatchEvent[])[]`, local como `cloud` y `sent` (fuera de `toCloudMatch`). `undoLast` apila lo que quita (uno o dos eventos, tal cual, con su `id` y `recordedAt`); `redoLast` desapila y los vuelve a añadir; `addEvent` y el cambio de reglas vacían la pila. `LiveView` gana `canRedo`. Al tomar el control desde la nube la pila empieza vacía.

Volver a enviar a la nube un evento con un `id` que ya estuvo no es problema: el servidor guarda el documento entero por revisión.

### D4. Intercambio de posiciones, solo en el dispositivo

`LiveMatch` gana `swapped: boolean`, local y fuera de `toCloudMatch`. La vista coloca las zonas en el DOM según `swapped` (no con `order` de CSS), para que el orden de lectura y el del foco coincidan con lo que se ve. Cambiarlo guarda el partido pero no sube la revisión ni dispara envío.

### D5. Tema de anotar y seguir

Preferencia por dispositivo en `localStorage` (`volleyscore.live-theme`: `light` | `dark`; sin valor, `light`), compartida por anotar y seguir. Mientras la pantalla está abierta, `<html>` lleva `.theme-dark` o una nueva `.theme-light` de `tokens.css`, que fija los valores claros y `color-scheme: light` aunque el sistema esté en oscuro. Va en `<html>` y no en la raíz de la vista para que la sigan el fondo de la ventana y los diálogos, que se añaden a `body`; sobra la regla `:root:has(main.live-main)`. El botón es un icono (luna en claro, sol en oscuro) con `aria-label` «Pasar a oscuro» / «Pasar a claro».

Sustituye, para anotar y seguir, la decisión D6 de `apple-ios-ui-redesign`; la vista previa sigue siempre oscura.

### D6. Zona de un equipo sin botones anidados

Cada zona es un `<section>` con el color del equipo que contiene:
- una cabecera con el **nombre** (botón que abre el diálogo de renombrar) y el **indicador de saque** (botón con `aria-pressed`; el activo no hace nada, el apagado llama a `correctServe` o, entre sets, a `startNextSet`);
- el **área de punto** (botón que ocupa el resto de la zona: puntos, reloj y marcas);
- debajo, el botón de **tiempo muerto**: «Tiempo muerto» con el icono de reloj y, en marcha, «Tiempo muerto · <nombre> · 00:25».

El nombre y el indicador tienen al menos 44 px de zona de pulsación y quedan fuera del área de punto, para que tocarlos no sume un punto. Desaparecen «Saca X · Cambiar» y la fila «¿Quién saca?».

### D7. Disposición

Una rejilla con áreas con nombre en `.live`:

- **Vertical (y ordenador):** fila 1 `volver · sets · compartir`; fila 2 `tema · «En curso: Set N» · ajustes`; avisos; zona del primer equipo; icono de intercambiar centrado sobre la junta entre zonas; zona del segundo; barra con «Deshacer» y «Rehacer» y, según la fase, «Cerrar set». En una ventana ancha y alta, el tamaño contenido y centrado de hoy.
- **Horizontal** (`orientation: landscape` y poca altura): franja superior de una línea con solo iconos (volver, tema, sets, ajustes, compartir; el texto pasa a `aria-label`); debajo, tres columnas `1fr auto 1fr`: primer equipo, columna central y segundo equipo a toda la altura. La columna central lleva el set en curso, el intercambiar (flechas giradas a izquierda y derecha), «Deshacer» y «Rehacer» apilados, «Cerrar set» cuando toca y los avisos.

Se eligió la columna central frente a «arriba y abajo» (zonas más bajas) y a botones flotantes (más toques erróneos): mantiene el intercambiar entre los equipos igual que en vertical y deja las zonas a toda la altura.

### D8. Ajustes y renombrar

- **Renombrar:** diálogo pequeño con un campo de texto, ya escrito y seleccionado; vacío vuelve a «Local» o «Visitante» (`DEFAULT_TEAM_NAMES`).
- **Ajustes:** hoja con tres grupos: «Equipos» (nombre y color, como en el formulario de empezar), «Formato» (segmentado 3 / 5) y «Sets» (una fila por set con puntos, diferencia y tiempos muertos, con los mismos límites que «Sets» de la aplicación; los cerrados, deshabilitados). «Guardar» aplica todo en un solo cambio (una revisión); «Cancelar» no toca nada. Nombres y colores no vacían la pila de rehacer; las reglas sí (D3).

Las funciones de dominio (`renameTeam`, `recolorTeam`, `changeRules`, `toggleSwap`, `redoLast`) son puras y se prueban con Vitest; la vista solo las llama.

### D9. Resumen del partido

Con la fase `finished`, el área de las zonas se sustituye por una tarjeta: «<ganador> gana 3-1» y una fila por set (`viewLiveMatch().results`) con el ganador destacado, el mismo tratamiento que `bottom` de `follow-view.ts`, que se extrae a un componente común. Debajo, «Deshacer» y «Volver».

## Risks / Trade-offs

- [Un `seguir` antiguo en caché no conoce `rules`] → lo ignora y sigue leyendo `bestOf` y los `set_start`, que ya llevan las reglas del set en curso.
- [Reescribir el `set_start` en curso cambia un evento ya enviado] → la nube guarda el documento entero por revisión; quien sigue recibe el set con la meta nueva.
- [Bajar la meta por debajo del marcador] → se pregunta si mantener lo anotado o corregirlo (D1); después el estado pasa a `set_won` y se ofrece cerrar; no se cierra solo.
- [Horizontal en móviles muy bajos (≤ 360 px de alto)] → los puntos y la columna central reducen tipografía con `clamp()`; se verifica a 640 × 360.
- [Cuatro botones nuevos en la cabecera] → iconos de 44 px con `aria-label`; en horizontal, sin texto.

## Migration Plan

Sin migración de datos: los valores por defecto (`rules`, `redo: []`, `swapped: false`) se aplican al leer de IndexedDB y de la nube. El servidor nuevo acepta documentos con y sin `rules`, así que el orden de despliegue no importa (web y `api/` se publican juntos desde `main`).

Al archivar: archivar antes `apple-ios-ui-redesign`, que crea `interface-design`, porque este cambio modifica su requisito «Modo claro y oscuro».
