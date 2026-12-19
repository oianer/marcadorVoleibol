# Proposal

## Why

Tras pasar la portada y la alineación a «Diseño», la pantalla mezcla tres vistas previas (la del marcador, la de la portada y la de la alineación) y reparte la portada en muchas pastillas sueltas, así que cuesta saber qué se está viendo y qué se está tocando. Además quedan detalles de estilo: la alineación de «Equipos» no tiene su recuadro hasta que se añade a alguien, dos botones de «Marcador» parecen etiquetas y el estado inicial desplegado tiene demasiadas líneas de separación.

## What Changes

- **Equipos**: «Alineación» lleva su recuadro blanco desde el principio, aunque aún no tenga a nadie, como los demás grupos.
- **Marcador**:
  - «El vídeo no comienza con el principio del partido» y «Restablecer» (en «Atajos de teclado») tienen forma de botón, para no confundirse con etiquetas.
  - Al desplegar el estado inicial solo queda una línea horizontal, entre «Equipo B» del marcador inicial y «Tiempos muertos ya pedidos», a la misma distancia de los dos.
- **Diseño, vista previa**: arriba a la izquierda, una sección «Vista previa» con una sola ventana y un interruptor «Partido» (por defecto), «Portada» y «Alineación», que muestra el marcador sobre el vídeo, la portada (editable) o la alineación. Las tres opciones se pueden ver aunque la portada o la alineación no vayan en el vídeo.
- **Diseño, sin «Modificar valores marcador»**: **BREAKING** desaparece el botón; a «Marcador» se va con su pestaña.
- **Diseño, Formato**: el recuadro «Formato» de la columna derecha recibe «Resolución» (solo el desplegable). «Momento» se conserva bajo ella solo cuando hay eventos anotados: sin eventos tiene un único valor y no aporta nada; con eventos permite ver el marcador en cualquier punto (aviso de tiempo muerto, marcadores de dos cifras, varios sets). «Nombre que se muestra» pasa a «Nombre completo», «Abreviatura», «Nombre corto», con «Abreviatura» por defecto en los diseños nuevos.
- **Diseño, Apariencia**: «Fondo» y «Texto» dejan de ir sangrados bajo «Usar los colores de cada equipo»; solo «Principal» y «Secundario» siguen dependiendo de él.
- **Diseño, Portada**: bajo «Vista previa», un único recuadro «Portada» con el interruptor «Portada en el vídeo» (activado por defecto, como ahora). Desactivado, se pliega y solo queda el interruptor. Activado, en el mismo recuadro y sin pastillas sueltas:
  - «Dónde va» y, encima del vídeo, «Empieza en», como ahora.
  - La duración en segundos.
  - «Plantilla», una fila con su desplegable y «Restablecer».
  - «Fondo», plegable, con las opciones de ahora. Con una imagen de fondo, «Cambiar imagen» y «Eliminar imagen»; sin imagen, «Elegir imagen», como los escudos.
  - «Mostrar», plegable, como ahora.
  - «Personalizar elementos» (antes «Elemento seleccionado»), plegable.
  - «Añadir», como ahora, salvo que «Añadir patrocinador» con la biblioteca vacía lleva a la pestaña «Patrocinadores» del proyecto.
- **Diseño, Alineación**: bajo «Portada», un recuadro «Alineación» con su interruptor y su duración, que también se pliega al desactivarlo.

## Capabilities

### New Capabilities
<!-- Ninguna -->

### Modified Capabilities
- `scoreboard-designer`: sección «Vista previa» con interruptor, sin «Modificar valores marcador», resolución y momento en «Formato», orden y valor por defecto de «Nombre que se muestra», «Fondo» y «Texto» sin sangría, nueva disposición de las columnas.
- `match-presentation`: recuadros «Portada» y «Alineación» plegables bajo la vista previa.
- `cover-editor`: paneles de la portada dentro de su recuadro, «Personalizar elementos», botones de la imagen de fondo y «Añadir patrocinador» con la biblioteca vacía.
- `team-management`: recuadro de la alineación desde el principio.
- `scoring-and-events`: botones con forma de botón y una sola separación en el estado inicial.

## Impact

- Web (`web/src`): `app/design-view.ts`, `components/design-preview.ts`, `components/presentation-preview.ts`, `app/presentation-card.ts`, `components/cover-editor.ts`, `components/cover-panels.ts`, `components/design-controls.ts`, `domain/create-project.ts` (estilo de nombre por defecto), `app/teams-view.ts`, `app/scoreboard-view.ts`, `app/initial-state-form.ts`, `components/shortcut-settings.ts`; estilos `design.css`, `cover.css`, `teams.css`, `scoreboard.css`.
- Sin cambios en el modelo del proyecto, en el paquete exportado ni en el renderer: el estilo de nombre por defecto solo afecta a los diseños nuevos.
- Documentación: `docs/documento-funcional.md`, `docs/guia-de-uso.md` y capturas de «Diseño», «Equipos» y «Marcador».
- Depende de cambios sin archivar (`reorganizar-pestanas-del-estudio`, `retoques-del-estudio`, `portada-personalizable`, `patrocinadores-en-el-video`): se archiva después de ellos.
