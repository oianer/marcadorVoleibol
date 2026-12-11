# Proposal

## Why

Al intercambiar las posiciones de los equipos, el «2 – 1» de la cabecera no dice de quién es cada número. Además, al ganarse un set solo aparece un botón «Cerrar set» en la barra, fácil de pasar por alto, y sobre un equipo blanco los elementos blancos de su tarjeta (el borde y la pastilla de quien saca) no se ven.

## What Changes

- El resultado en sets de anotar y de seguir muestra cada número en un recuadro del color de su equipo.
- Al anotar, los recuadros van en el mismo orden que las tarjetas: se intercambian con ellas.
- Al alcanzarse la puntuación que gana un set, se pregunta «¿Cerrar set?». Con «Sí» se cierra el set y arranca la cuenta atrás de descanso; con «No» queda como hoy, con el botón «Cerrar set» y «Deshacer».
- Sobre un equipo de color claro (blanco, amarillo…), los elementos de su tarjeta pasan a tonos oscuros, también el borde y la pastilla de saque.
- Al anotar, los puntos de cada equipo quedan centrados en su tarjeta también en vertical.
- No cambian el programa de Windows, el marcador que se graba sobre el vídeo ni los datos guardados.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `live-scoring`: la pregunta al ganarse un set; resultado en sets con los colores de los equipos; elementos legibles sobre colores claros.
- `live-sharing`: resultado en sets con los colores y elementos legibles sobre colores claros al seguir un partido.

## Impact

- `web/src/app/live-view.ts` y `follow-view.ts`, `web/src/styles/live.css` y `follow.css`, `web/src/components/choice-dialog.ts`.
- Sin cambios en el dominio, la nube, `api/` ni `renderer/`.
- Parte de la pantalla de `live-scoring-console-v2`: se implementa después de fusionar el PR #170 (tema claro) y se archiva después de ese cambio.
- `docs/documento-funcional.md`.
