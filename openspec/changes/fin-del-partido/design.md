# Design

## Context

Ver proposal.md. Estado actual comprobado en el código:

- `MatchState` ya calcula `matchWinner` y `setsWon`, que incluye el set actual en cuanto se gana.
- `scoreboardState` es la única vía por la que la línea temporal, la vista previa y la exportación obtienen lo que se dibuja.
- `drawScoreboard` reserva la franja del letrero solo si el diseño muestra el de tiempo muerto (E3 de `marcador-tiempos-muertos-y-posicion`), y el tamaño de imagen con `ScoreboardSlots` (S2 de `marcador-sets-anteriores`). Todas las imágenes de un paquete miden igual.
- Un `set_start` posterior al final del partido se señala y no tiene efecto: el set no empieza.

## Goals / Non-Goals

**Goals:**
- No tocar el renderer, el formato ni el diseño guardado.
- Generar los mismos SVG que ahora en los proyectos que no llegan al final del partido.

**Non-Goals:**
- Reglas nuevas sobre cuándo termina un partido.

## Decisions

### F1. El final sale del estado del partido

`ScoreboardState` gana `matchEnd: TeamId | null`: `matchWinner` si además `setWinner` no es `null`; si no, `null`. La segunda condición evita que lo haya si los sets indicados como anteriores ya dan por ganado el partido, y ningún set del vídeo lo decide. Un set de más no empieza, así que no lo quita. `scoreboardChanges` no cambia: no hay tiempos que calcular, y correcciones y deshacer funcionan sin casos nuevos.

Alternativa descartada: un evento `match_end`. Habría que anotarlo a mano y puede contradecir al marcador.

### F2. Sitio reservado solo si el partido termina

`ScoreboardSlots` gana `matchEnd: boolean`, cierto si en algún paso de `replay` lo hay, aunque luego se corrija. Entonces:

- La franja del letrero se reserva aunque `visible.timeoutNotice` sea falso.
- El tamaño de la imagen es el mayor, en ancho y en alto, del marcador normal más grande y del final. Lo calcula `slots`, no el estado.

Con un vídeo por set solo afecta al del último.

### F3. Sets ganados añadidos sin recolocar lo demás

Con `matchEnd` se añade la celda de sets en su sitio. Todo lo demás se decide con `design.visible`: que haya celda de equipo, dónde van las marcas de tiempos muertos y el tamaño de las parejas del horizontal, calculado con el ancho sin esa celda. Así nada cambia de tamaño al terminar.

Si el diseño ocultaba todos los elementos, se ven solo los sets y el letrero, al ancho que resulte.

### F4. Un solo dibujo de letrero

`drawNotice` recibe el texto y los colores. Con `matchEnd` dibuja «FIN DEL PARTIDO»; si no, el de tiempo muerto como hasta ahora. Los colores salen de `colorsOf`, igual que en aquel: con «colores de equipo» desactivado, los generales. «Debajo» sigue también su regla: encima si el marcador está abajo, para no salirse del vídeo.

### F5. Sin opción para desactivarlo

Es lo pedido, y evita un campo en el formato.

## Risks / Trade-offs

- **[En el vídeo del último set, sin los sets anteriores indicados, el partido nunca termina y no hay letrero]** → La guía indica rellenarlos en **Sets**; basta con cuántos ganó cada equipo.
- **[Con los sets ocultos, el marcador se ensancha al final]** → Solo en ese momento, creciendo hacia el interior del vídeo.
- **[Con el aviso de tiempo muerto oculto, la franja reservada impide llevar el marcador al borde contrario al anclado]** → Al arrastrarlo a la otra mitad cambia el anclaje, como ya ocurre con el aviso visible.
- **[El vídeo acaba justo tras el último punto y apenas se ve]** → Depende de la grabación; no se alarga el vídeo.
