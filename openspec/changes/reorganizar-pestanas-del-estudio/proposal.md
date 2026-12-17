# Proposal

## Why

Las pestañas del estudio no siguen el orden en que se piensa un partido: el formato está en «Partido», pero sus reglas en «Sets»; la portada y la alineación, que son diseño del vídeo, están en «Partido»; y el estado inicial, que solo importa al empezar a anotar, está en una pestaña aparte. Además, el botón «Patrocinadores» de las pantallas de inicio se ve aunque nunca se haya usado ninguno, y el título «Del escudo» no dice qué son esos colores.

## What Changes

- **Patrocinadores**: el botón «Patrocinadores» de las pantallas de inicio (la de la web y la de partidos disputados) solo se ve si la biblioteca tiene algún patrocinador. Con la biblioteca vacía, se llega a ella desde la pestaña «Patrocinadores» de un proyecto («Añadir el primero»).
- **Equipos**: la fila de colores sacados del escudo se titula «Sugerencias» en lugar de «Del escudo».
- **Partido**: queda con los datos del partido, como ahora, y el recuadro «Formato», que reúne el formato y las reglas:
  - El selector de formato, como ahora.
  - El interruptor «Según reglas oficiales», marcado por defecto, con un texto discreto debajo: «Sets a 25 puntos, salvo el último, a 15, siempre con diferencia de 2. Dos tiempos muertos por set y equipo.» (en un amistoso, el texto de sus reglas).
  - Al desmarcarlo desaparece el texto y aparecen «Jugar todos los sets» (desmarcado), «Puntos set normal» (25), «Puntos último set» (15), «Diferencia puntos para ganar set» (2) y «Número tiempos muertos» (2). En un amistoso no aparecen «Jugar todos los sets» ni «Puntos último set».
  - No se añaden la duración del tiempo muerto ni el tiempo entre sets: el estudio no los usa.
- **Sets**: **BREAKING** la pestaña desaparece. Sus reglas pasan a «Formato», en «Partido», y el estado inicial, a «Marcador». Las direcciones antiguas `#/proyecto/<id>/sets` llevan a «Partido».
- **Marcador**: antes del primer set, el botón «Modificar los puntos de partida» se llama «El vídeo no comienza con el principio del partido» y despliega el estado inicial completo que ahora está en «Sets»: set en que empieza, quién saca, marcador inicial, tiempos muertos ya pedidos y sets anteriores. En los sets siguientes, «Modificar los puntos de partida» sigue como ahora.
- **Diseño**: la columna de la izquierda lleva, de arriba abajo, la vista previa, «Modificar valores marcador», la resolución y el momento, y todo lo de la portada que sale de «Partido»: portada, alineación y su vista previa.

## Capabilities

### New Capabilities
<!-- Ninguna -->

### Modified Capabilities
- `volleyball-rules`: las reglas y «Jugar todos los sets» pasan al recuadro «Formato» de «Partido», con el interruptor «Según reglas oficiales» y una regla para los sets normales y otra para el último; desaparece la pantalla «Sets».
- `scoring-and-events`: el inicio del primer set ofrece «El vídeo no comienza con el principio del partido» con el estado inicial completo; las referencias a «Sets» pasan a ese panel.
- `match-presentation`: la portada y la alineación se configuran en «Diseño», bajo la vista previa del marcador.
- `scoreboard-designer`: disposición de la columna izquierda de «Diseño».
- `team-management`: título «Sugerencias» para los colores sacados del escudo.
- `sponsor-library`: el botón de la biblioteca en las pantallas de inicio solo con patrocinadores.
- `project-management`: secciones del proyecto sin «Sets» y redirección de las direcciones antiguas.

## Impact

- Web (`web/src/app`): `routes.ts`, `match-view.ts`, `sets-view.ts` (se reparte y desaparece como sección), `scoreboard-view.ts`, `design-view.ts`, `teams-view.ts`, `home-view.ts`, `disputed-view.ts`, `sets-check.ts`; estilos de `design.css` y de los sets.
- Sin cambios en el modelo del proyecto, en el paquete exportado ni en el renderer.
- Documentación: `docs/documento-funcional.md`, `docs/guia-de-uso.md` y capturas de «Partido», «Sets», «Marcador», «Diseño», «Equipos» y las pantallas de inicio.
- Depende de cambios sin archivar (`patrocinadores-en-el-video`, `colores-desde-el-escudo`, `jugar-todos-los-sets`, `retoques-del-estudio`, `portada-personalizable`): se archiva después de ellos.
