# Proposal

## Why

Con el móvil en horizontal, la columna central de anotar (el set en curso, el intercambiar, «Deshacer» y «Rehacer») queda pegada arriba, con un hueco vacío debajo, en lugar de centrada entre los dos equipos. Además, la barra de direcciones del navegador resta altura a la pantalla de anotar; poder ocultarla da zonas más grandes. Y al terminar el partido, «Deshacer» y «Volver» se van a una columna a la derecha que roba ancho al resultado, cuando lo natural es tenerlos debajo del marcador final, como en vertical.

## What Changes

- **Columna central en horizontal**: el set en curso, el intercambiar y «Deshacer»/«Rehacer» (y «Cerrar set» cuando toca) quedan centrados en vertical en el espacio entre la franja de arriba y el borde inferior de la ventana, a la altura de las zonas de equipo.
- **Partido terminado en horizontal**: el resultado ocupa todo el ancho; «Deshacer» y «Volver» van en una fila en la parte inferior de la ventana, debajo del marcador final; el título «Partido terminado» pasa a la franja de arriba, entre los botones de la izquierda (volver y sol/luna) y los de la derecha (ajustes y compartir), en el sitio del recuadro del resultado en sets.
- **Pantalla completa en horizontal**: un botón de pantalla completa (esquinas hacia fuera, «Maximizar» para los lectores de pantalla) a la derecha de la franja de arriba, después de «Compartir», pone la web a pantalla completa y oculta la barra de direcciones; en pantalla completa pasa a «Minimizar» (esquinas hacia dentro). Es solo para el móvil en horizontal y donde el navegador lo permite (Chrome de Android): en iPhone, Safari no lo ofrece y el botón no sale; en el ordenador tampoco.
- En vertical no cambia nada.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `live-scoring`: disposición horizontal de la pantalla de anotar, con el partido en curso y terminado.

## Impact

- `web/src/app/live-view.ts` (título del fin de partido en la franja y botón de pantalla completa), `web/src/components/icons.ts` y `web/src/styles/live.css`; `web/src/styles/match-end.css` si hace falta ajustar la altura.
- La pantalla de seguir (`follow-view.ts`) y la ventana de fin de partido (`match-end.ts`) no cambian.
- Sin cambios en el dominio, la nube ni `renderer/`.
- `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`. Capturas en la #151.
