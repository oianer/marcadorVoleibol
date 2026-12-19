# Proposal

## Why

Al usar el `.exe` con proyectos reales, varias pantallas del estudio se leen peor de lo que deberían:

- Los campos en los que se puede escribir no se distinguen del resto de la fila hasta que se pulsan. En «Anotar» ya se resolvió con una línea fina del color del foco; en el estudio sigue pasando en «Partido», «Equipos», «Sets», «Diseño» y en el nombre de la cabecera.
- Los títulos de los grupos («Formato», «Se muestra», «Nombres»…) usan un gris que apenas se separa del fondo.
- Algunas filas están mal repartidas: el nombre del partido queda en un campo muy estrecho, los segundos de la alineación saltan a la línea siguiente y los de la portada ocupan mucho más de lo necesario, y el nombre corto de un equipo no cabe junto a su etiqueta.
- En «Sets», lo que se despliega al marcar «El vídeo no empieza al principio del partido» y los resultados de los sets anteriores aparecen sueltos, y el aviso de que faltan datos sale lejos de los campos que hay que rellenar.
- En «Diseño», los colores generales se mezclan con la tipografía aunque se usen los de cada equipo, y hay textos de ayuda que ya no aportan.
- Lo habitual es querer la portada y que el marcador se vea desde el principio del vídeo, pero hay que activarlo en cada proyecto.
- En «Marcador», el vídeo ocupa como mucho un tercio del alto de la ventana, aunque esté maximizada.

## What Changes

- **Campos visibles**: todo campo en el que se escribe (texto, número, fecha, hora y tiempo) lleva una línea fina del color del foco, en todas las secciones del proyecto, en sus diálogos y en el nombre de la cabecera, que pasa a verse como los demás campos.
- **Títulos de grupo más oscuros**, con el mismo tono que la etiqueta «Código del partido» de la portada web.
- **Partido**: el nombre del partido va en su propia línea bajo la etiqueta, como el texto libre de la portada. La duración de la portada y la de la alineación van en la misma línea que su etiqueta, con un campo estrecho e igual en las dos.
- **Equipos**: «Nombre corto para marcador (opc.)», de 3 caracteres como máximo y en la misma línea que su etiqueta. «Nombre» y «Abreviatura» tienen el mismo ancho.
- **Sets**: lo que despliegan «Este partido usa otras reglas» y «El vídeo no empieza al principio del partido» queda dentro de su recuadro; los resultados de los sets anteriores, agrupados; y el aviso de datos que faltan, junto a esos campos.
- **Diseño**: los colores generales quedan anidados bajo «Usar los colores de cada equipo». Desactivado, se ven los cuatro; activado, solo «Fondo» y «Texto», que siguen usándose. Se quitan los textos de ayuda de «Apariencia», «Posición y escala» y «Cuándo se ve» (se conserva el aviso de que el marcador no llegará a verse).
- **Valores por defecto de un proyecto nuevo**: portada activada y marcador que aparece al comenzar el vídeo. Los proyectos existentes no cambian.
- **Marcador**: el vídeo aprovecha el alto de la ventana y un botón «Ampliar» lo muestra a toda la ventana con los controles básicos flotando encima.

Fuera de esta propuesta: los partidos amistosos con número de sets libre (cambio `partido-amistoso`) y la pantalla «Vídeo», que cambia en `limite-de-tamano-del-video`.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `interface-design` (añadida por `apple-ios-ui-redesign`, aún sin archivar): campos editables con línea y títulos de grupo más oscuros.
- `project-management`: el campo del nombre en la cabecera sigue el estilo de los demás.
- `match-presentation`: portada activada por defecto; filas del nombre y de las duraciones.
- `team-management`: nombre corto de 3 caracteres y anchos iguales.
- `volleyball-rules`: opciones de «Sets» enmarcadas y aviso junto a los campos.
- `scoreboard-designer`: colores anidados, textos de ayuda fuera y marcador desde el comienzo del vídeo por defecto.
- `video-playback`: reproductor más grande y modo ampliado.

## Impact

- `web/src/styles/`: `components.css` (campos y títulos), `shell.css` (cabecera), `player.css` y `scoreboard.css` (reproductor y modo ampliado), `design.css`, `teams.css` y estilos de «Sets».
- `web/src/app/`: `match-view.ts`, `teams-view.ts`, `sets-view.ts`, `scoreboard-view.ts`; `web/src/components/`: `design-controls.ts`, `overlay-visibility.ts`, `project-title.ts`, `player-panel.ts`.
- `web/src/domain/`: `create-project.ts` y `presentation.ts` (valores por defecto de proyectos nuevos). Sin cambios en el formato del proyecto ni en el renderer.
- Documentación: `docs/documento-funcional.md`, `docs/guia-de-uso.md` y las capturas `exe-04` a `exe-17`, `exe-25` a `exe-27` y las nuevas del modo ampliado.
- Orden de archivo: después de `apple-ios-ui-redesign`, porque modifica requisitos que ese cambio añade o reescribe.
