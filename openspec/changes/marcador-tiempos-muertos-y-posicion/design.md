# Design

## Context

Ver proposal.md. Estado actual comprobado en el código:

- El formato `compact` ya apila los equipos (`scoreboard-svg.ts`) y usa `shortName || abbreviation`; el horizontal, `shortName || name`.
- La posición es un anclaje de nueve y dos márgenes en unidades de diseño (D8 de `volleyscore-v1`). El marcador se reduce si no cabe dejando el margen a **ambos** lados, así que alejarlo mucho de un borde lo encoge.
- `timeline.json` tiene un único `size`: todas las imágenes de un paquete miden igual.
- Los eventos que incumplen las reglas se señalan y no tienen efecto (`match-state.ts`).

## Goals / Non-Goals

**Goals:**
- Que el renderer siga sin saber de voleibol (D1): ni tiempos muertos ni letreros.
- No perder proyectos ni paquetes ya creados.

**Non-Goals:**
- Cambiar la composición con FFmpeg o las salidas.

## Decisions

### E1. El tiempo muerto es un evento más

`{ type: 'timeout', team, payload: {} }`. `SetRules` gana `maxTimeouts`, así que aparece en `rules.sets` y en el `set_start`, que además guarda `timeouts` (ya pedidos por equipo), como `score`. `initialState` gana el mismo campo. El estado del partido lleva la cuenta; uno de más produce una incidencia `no_timeouts_left` y no tiene efecto.

Alternativa descartada: un máximo único para todo el partido. «Por set» ya tiene su sitio en las reglas de cada set.

### E2. El letrero se resuelve en la línea temporal

`scoreboardChanges` añade un cambio sin evento asociado a los 30 000 ms de cada tiempo muerto, salvo que antes haya un punto, `set_start` o `set_end`. El estado dibujado incluye `timeouts`, `maxTimeouts` y el equipo del letrero o `null`. El renderer recibe solo imágenes y tiempos.

Los eventos sin tiempo ya impiden generar el vídeo; no hay caso nuevo.

### E3. Letrero dentro de la misma imagen

Si el diseño muestra el letrero, todas las imágenes reservan una franja transparente del alto del letrero: debajo si el anclaje es superior, encima si es inferior, y a ambos lados si está centrado en vertical, para que el marcador no se desplace. El fondo, el borde y la opacidad cubren solo el marcador.

Alternativa descartada: una segunda capa en FFmpeg. Obliga a cambiar el renderer y el contrato.

Las distancias de E4 se refieren al borde de la imagen, que en su lado anclado coincide con el del marcador.

### E4. Posición en porcentaje, con los mismos nueve anclajes

`position: { anchor, offsetX, offsetY }`, de 0 a 100, sobre el ancho y el alto del **vídeo**. Se conservan los anclajes porque deciden hacia dónde crece el marcador cuando cambia de tamaño.

- Factor = `min(unidad × escala, ancho / w, alto / h)`: la posición ya no interviene.
- La distancia se limita a `total − tamaño`.
- Desaparece el límite del 45 %.
- `placement.ts`, `placement.py` y `fixtures/placement.json` cambian a la vez.

Alternativa descartada: mantener unidades y convertir en pantalla. La web no conoce la proporción del vídeo, y «5 % desde arriba» dejaría de ser cierto en uno vertical.

### E5. Arrastre en la vista previa

Eventos `pointer` sobre el SVG de la vista previa, convirtiendo a coordenadas del fotograma. El anclaje se elige por la mitad en la que queda el centro del marcador, con imán al centro a menos del 2 %. Se guarda al soltar, no en cada movimiento. El marcador arrastrable es enfocable para las flechas. La función que pasa de rectángulo a posición es pura y va en `domain/`.

### E6. Marcas

Cuadrados pequeños en una franja bajo el contenido de la celda del equipo (o bajo sus números si la celda está oculta). Aumentan el alto de la fila, no el ancho. Con máximo 5 caben al reducir su lado. El alto reservado usa el mayor `maxTimeouts` del proyecto, para que no cambie entre sets.

### E7. Nombre que se muestra

`nameStyle: 'full' | 'short' | 'abbreviation'` en el diseño; si el texto elegido está vacío se usa `name`. El valor interno `compact` no cambia: solo la etiqueta «Apilado».

### E8. Esquema 2

`MIGRATIONS[0]` convierte los paquetes de la versión 1. La misma conversión se aplica una vez a los proyectos guardados, subiendo la versión de la base de datos IndexedDB a 2:

| Campo | Valor al migrar |
|---|---|
| `maxTimeouts` (reglas y `set_start`) | 2 |
| `timeouts` (`initialState` y `set_start`) | 0 y 0 |
| `visible.timeouts`, `visible.timeoutNotice` | `true` |
| `nameStyle` | `abbreviation` si es `compact` y ningún equipo tiene nombre corto; si no, `short` |
| `offsetX`, `offsetY` | `marginX / 19,2` y `marginY / 10,8` (16:9) |

El renderer pasa a admitir solo la versión 2.

### E9. Reproductor con el `<video>` del navegador

`URL.createObjectURL` sobre el archivo elegido: no hay subida ni copia. El archivo y la posición se guardan en memoria por proyecto, como el cronómetro, y se liberan al cambiar de vídeo. El tiempo de un evento es `currentTime` en milisegundos enteros, con el mismo origen que usa el renderer (D4).

El marcador encima es un SVG superpuesto que usa `drawScoreboard` y `placeScoreboard` con el tamaño del vídeo, así que coincide con el resultado sin código de dibujo nuevo. Una función pura de `domain/` da el estado en un instante, admitiendo eventos sin tiempo.

El fondo del diseñador es el fotograma actual del mismo archivo.

Alternativas descartadas: conectar con el reproductor de Google Drive (no ofrece el tiempo a otra página) y que la web recuerde el archivo entre sesiones (la API necesaria no está en todos los navegadores).

## Risks / Trade-offs

- **[El navegador no reproduce el formato, p. ej. HEVC según el equipo]** → Se explica y se anota como hasta ahora; el renderer sí lo procesa.
- **[El reloj del navegador y el de FFmpeg difieren en algún contenedor]** → Se comprueba con grabaciones reales comparando fotogramas; «Desplazar» corrige una diferencia constante.

- **[En un apilado con un solo nombre corto, el otro equipo pasa de abreviatura a nombre completo]** → Se corrige eligiendo «Abreviatura» o rellenando el nombre corto.
- **[En vídeos verticales, la posición migrada no es idéntica]** → Se calcula para 16:9, que es lo habitual; se ajusta arrastrando.
- **[Las marcas encendidas aparecen en proyectos antiguos sin tiempos muertos anotados]** → Se ocultan en el diseño.
- **[La franja del letrero impide llevar el marcador al borde contrario al anclado]** → Al arrastrar a la otra mitad cambia el anclaje.
- **[Un atajo propio ya usa `Q` o `W`]** → El suyo prevalece y el nuevo queda sin tecla.

## Migration Plan

1. Terminar `volleyscore-v1` y archivarlo antes de archivar este cambio: sus especificaciones son la base de las modificaciones.
2. Web y renderer cambian en el mismo PR que sube la versión de esquema, para que `main` nunca genere paquetes que el renderer no lea.
3. La web se despliega desde `main`. Volver a un despliegue anterior dejaría sin abrir los proyectos ya guardados con el esquema 2: exportar una copia antes de la primera prueba.
4. La v1.0.0 se publica después.
