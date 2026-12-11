# Design

## Context

- Al terminar el partido, `live-view.ts` oculta las zonas y muestra `.live-summary`: «X gana 3-1» y `setResults`. `follow-view.ts` pinta «Resultado final» a partir de `LiveSummary`, que no lleva eventos.
- Cada evento de un partido en directo lleva `recordedAt`, la hora real del toque. `replay` (`match-state.ts`) da el estado tras cada evento: marcador, saque, tiempos muertos y set.
- La nube guarda por código el resumen (`/api/live/<código>`) y el registro completo (`/api/log/<código>`); los dos se leen solo con el código y tienen CORS abierto. El registro no tiene jugadoras ni datos personales (`live-sharing`, «Datos publicados»).
- `vercel.json` redirige `/v/<código>` a `#/ver/<código>`.
- `live-match-list.ts` ofrece «Continuar», descargar (ZIP) y compartir (ZIP con `navigator.share`); «Eliminar» borra solo del dispositivo. No hay ruta para borrar de la nube.
- El logotipo de Rotamos está en `public/apple-touch-icon.png`; `text-measurer.ts` carga las tipografías de la web para dibujar en `<canvas>`.

## Goals / Non-Goals

**Goals:** un final de partido claro y compartible; repasar cada set sin el vídeo; un enlace que sirva igual durante y después del partido; borrar de verdad un partido.

**Non-Goals:** estadísticas por jugadora o por tipo de punto (las da el vídeo); guardar imágenes o PDF en el servidor; historial de partidos no anotados en directo; cambios en el `.exe`.

## Decisions

### D1. Estadísticas como función pura del registro

`matchStats(match: ScoredMatch)` en `domain/match-stats.ts` devuelve:

- `startedAt`: `recordedAt` del primer punto del partido; es la fecha y hora que se muestran (hora local de quien mira).
- `duration`: del primer punto del partido al cierre del último set, descansos incluidos.
- Por set: número, resultado final, ganador, duración y `columns`.
- Duración de un set: del primer punto del set a su `set_end` (o al punto que lo gana, si falta). Se excluye lo anterior al primer punto, que es calentamiento o descanso. Formato `mm:ss`, o `h:mm:ss` desde una hora.
- `columns`, en orden:
  - `point`: equipo que gana el punto y su tanteo tras él.
  - `timeout`: equipo que lo pide y su número en el set (1.º, 2.º); columna estrecha.
  - `score_correction`: tanteo corregido en las dos filas, en gris.
  - `serve_change` sin punto no es columna: la cronología ya muestra el saque por las rachas.

Se calcula con `replay`, sin reglas propias, y se prueba con Vitest: partido de 3 sets con tiempos muertos, set con corrección de marcador, set a 15 y partido a medias (último set sin `set_end`).

### D2. La pantalla «Estadísticas»

Con el estilo de la web (tarjetas, tipografía y colores de anotar y seguir, en claro y en oscuro):

- **Barra superior**: «Volver» (chevron) a la izquierda, título «Estadísticas» y el botón de compartir (mismo menú que D6) a la derecha.
- **Cabecera**: a la izquierda, la fecha (`11/12/2026`), la hora de inicio con icono de reloj y la duración total con icono de cronómetro; en el centro, `Local [0] - [3] Visitante`, con cada cifra en un recuadro del color de su equipo; los nombres van en el color del texto, porque un color de equipo oscuro no se lee sobre el fondo oscuro.
- **Una tarjeta con todos los sets**, uno debajo de otro. Por set: «Set 1» con icono de cronómetro y su duración; a la izquierda, fijo, el tanteo final de cada equipo en un recuadro de su color, uno encima de otro; a la derecha, la franja de dos filas separadas por un filete.
- **La franja**: cada columna es un punto. La cifra (el tanteo del equipo tras ese punto) va en un recuadro pequeño del color del equipo, en su fila; la otra fila queda vacía en esa columna. Así las rachas de un mismo equipo muestran quién sacaba. El tiempo muerto es una columna con un reloj en la fila del equipo que lo pidió, entre los dos puntos en que se pidió, dentro de un recuadro del color de ese equipo, como los puntos.
- **Deslizar**: la franja de cada set se desplaza en horizontal con el dedo (`overflow-x: auto`, sin barra visible en móvil) mientras los recuadros del tanteo final quedan fijos. Los sets se recorren con el desplazamiento vertical de la página. En vertical es la misma franja con menos columnas visibles.
- Cifras con la tipografía de la web y `tabular-nums`. Colores de texto sobre los recuadros con `readableTextColor`. Funciona en claro y en oscuro.
- Lectores de pantalla: cada set es una tabla de dos filas; el reloj se anuncia «Tiempo muerto de <equipo>».

### D3. Una sola ventana de fin de partido

Componente `matchEnd(teams, results, setsWon)`, común a anotar y seguir: el título «Partido terminado», que deja de salir en la cabecera junto con el recuadro del resultado en sets (queda solo mientras se juega); dos recuadros, cada uno con el color del equipo, su nombre y sus sets ganados en grande (letra con `readableTextColor`), el ganador primero; debajo, los parciales en una línea en el mismo orden de equipos, separados por « / ». Bajo la tarjeta, «Estadísticas» (icono de gráfico de barras) y «Compartir» (icono de compartir de iOS), botones `button--tinted` del mismo ancho.

Al anotar sustituye a `.live-summary`; «Deshacer» sigue en la barra como hoy. Al seguir, ocupa el lugar del marcador cuando `phase === 'finished'`.

### D4. El enlace del historial es el de seguir

No hay ruta nueva: `#/ver/<código>` con el partido terminado muestra la ventana de fin de partido, y `#/ver/<código>/estadisticas` la pantalla de estadísticas («Volver» regresa a la ventana). Para las estadísticas, quien sigue lee `/api/log/<código>` una vez al ver el partido terminado y deja de consultar el resumen.

Al anotar, «Estadísticas» abre `#/anotar/<id>/estadisticas` con el registro del dispositivo, que funciona sin conexión.

«Compartir historial» comparte `https://<dominio>/v/<código>` con el texto «Resultado del partido <Local> – <Visitante>: <enlace>». Sin código todavía (partido nunca enviado), la opción aparece deshabilitada con «Sin conexión».

Alternativa descartada: una ruta `#/historial/<código>` aparte, que obligaría a pasar otro enlace y dejaría inútiles los ya compartidos.

### D5. Imagen y PDF en el dispositivo

- **Imagen**: PNG apaisado con el fondo oscuro de la web, dibujado en `<canvas>` con las tipografías de `text-measurer`. Arriba a la izquierda, fecha y duración total; arriba en el centro, el resultado como en la cabecera de D2. Debajo, una tarjeta con todos los sets completos, como en D2 pero sin desplazamiento: la anchura sale del set más largo (mínimo 1600 px). Al pie, centrado, el logotipo de Rotamos y «Marcador · Rotamos».
- **PDF**: A4 vertical, fondo blanco. Título «Marcador · Rotamos», debajo la fecha y la hora; una tabla con un cuadrado del color, el nombre y los sets de cada equipo; por set, «Set N · mm:ss» y la cronología en tablas de dos filas (cuadrado de color y nombre a la izquierda, una celda por columna) partidas en bloques de hasta 22 columnas, con el reloj (y «T1»/«T2» como texto alternativo) donde hubo tiempo muerto. Pie de cada página: filete, logotipo de Rotamos, «Marcador · Rotamos», `marcador.rotamos.es` y número de página.
- El PDF lo escribe un generador propio mínimo (`export/pdf-writer.ts`, sin dependencias) con texto y rectángulos vectoriales en Helvetica (fuente estándar del PDF, sin incrustar) y el logotipo como imagen JPEG. Así el texto es seleccionable y el archivo pesa pocos KB. Los nombres se escriben en WinAnsi; un carácter fuera de él se sustituye por «?».
- Ambos se crean al pedirlos y se pasan a `navigator.share({ files })`; si el navegador no puede compartir archivos, se descargan. No se envían a ningún servidor.
- iOS exige compartir justo tras el toque: el archivo se prepara al abrir el menú «Compartir» (como hoy en `live-match-list.ts`), no al elegir la opción.

### D6. El menú «Compartir»

Hoja con estilo iOS (`choiceDialog` ampliado o una lista de acciones): «Compartir imagen» (icono de cámara), «Compartir PDF» (icono de documento), «Compartir historial» (icono de enlace) y, separado, «Cancelar». Iconos nuevos en `icons.ts`, del mismo trazo que los actuales.

### D7. Borrar de la nube

`DELETE /api/matches/<id>` con la cabecera `X-Edit-Key` y el identificador del dispositivo, con las mismas comprobaciones que el envío: solo el dispositivo con el control puede borrar; un secreto incorrecto responde igual que un partido inexistente. Borra `live:edit`, `live:summary` y `live:log`. Cuenta para el límite de peticiones del origen.

En «Partidos anteriores», «Eliminar» pide confirmación («¿Eliminar «X – Y»? Dejará de verse con su enlace y se borrará de este dispositivo.») y borra primero de la nube y luego del dispositivo. Sin conexión, no borra nada y lo dice. Si el dispositivo ya no tiene el control, solo borra del dispositivo, y la confirmación lo dice. Vale para partidos terminados y a medias: «Eliminar» significa lo mismo en todos.

### D8. Partidos terminados en la lista

Fila: nombre como hoy; en lugar de «Continuar», el resultado con los recuadros de sets de colores (componente de `set-boxes.ts`) como enlace al historial (`#/ver/<código>`; sin código, `#/anotar/<id>`, que también muestra el final). Botones de icono: compartir (comparte el enlace del historial, no el ZIP; en ordenador copia el enlace), descargar (ZIP, sin cambios) y «Eliminar».

## Risks / Trade-offs

- [El registro de un partido largo es mayor que el resumen] → se lee una sola vez, al terminar; unas decenas de KB.
- [Hora del dispositivo que anota mal puesta] → fecha y duraciones salen de `recordedAt`; las duraciones no dependen de la hora absoluta, la fecha sí. Se acepta.
- [Helvetica sin incrustar no tiene todos los caracteres] → los nombres con letras fuera de WinAnsi salen con «?» en el PDF; la imagen sí los muestra.
- [Borrar de la nube deja enlaces rotos] → es lo que se pide; la confirmación lo avisa.
