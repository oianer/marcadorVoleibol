# Proposal

## Why

Al terminar un partido, la pantalla de anotar solo dice «X gana 3-1» y lista los sets; quien sigue el partido ve algo parecido. No hay forma de repasar cómo fue cada set ni de pasar el resultado a las familias o al grupo del equipo más allá del enlace para seguirlo. Además, en «Partidos anteriores» un partido terminado se presenta igual que uno a medias («Continuar»), y «Eliminar» lo borra del móvil pero lo deja en la nube.

## What Changes

- **Ventana de fin de partido**, igual al anotar y al seguir: el resultado en grande, con el nombre de cada equipo en un recuadro de su color y los sets ganados; debajo, los parciales («25-20 / 23-25 / 25-18 / 25-21»). Bajo la ventana, dos botones: «Estadísticas» y «Compartir», cada uno con su icono.
- **Pantalla de estadísticas**: fecha, hora y duración del partido, resultado, duración de cada set y, por set, la cronología punto a punto en dos filas, una por equipo (las rachas muestran quién sacaba), con un reloj donde un equipo pidió tiempo muerto. Cada set se desliza en horizontal; el comportamiento es el mismo en horizontal y en vertical. «Volver» arriba a la izquierda.
- **Compartir**, con tres opciones:
  - «Compartir imagen» (icono de cámara): una imagen del resultado con «Marcador · Rotamos» y el símbolo de Rotamos al pie.
  - «Compartir PDF»: un documento con el resultado y las estadísticas, con la misma marca.
  - «Compartir historial»: el enlace del partido, que abre la ventana de fin de partido y, desde ella, las estadísticas.
  - La imagen y el PDF se generan en el dispositivo al pedirlos y no se guardan en ningún servidor.
- **El enlace para seguir es también el del historial**: una vez terminado el partido, `/v/<código>` abre la ventana de fin de partido. Los enlaces que ya se pasaron durante el partido sirven después sin cambiar nada.
- **Partidos anteriores**, para un partido terminado: en lugar de «Continuar», el resultado, que abre el historial; «Compartir» comparte el enlace del historial; «Descargar» sigue guardando el ZIP; «Eliminar» lo borra también de la nube.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `live-scoring`: ventana de fin de partido, estadísticas y compartir al anotar.
- `live-sharing`: el mismo final al seguir; el enlace como historial; borrar un partido de la nube.
- `app-home`: partidos terminados en «Partidos anteriores».

## Impact

- Dominio nuevo y puro: `web/src/domain/match-stats.ts` (cronología, duraciones, fecha), con pruebas.
- Vistas: `live-view.ts` y `follow-view.ts` (ventana de fin), vista nueva de estadísticas, menú y generadores de compartir (`web/src/export/`), `live-match-list.ts`, `routes.ts`, `icons.ts`.
- Nube: `DELETE /api/matches/<id>` con el secreto de edición en `web/src/server/` y su ruta en `api/`. Quien sigue un partido terminado lee además `/api/log/<código>`, que ya es público con el código.
- Sin dependencias nuevas: imagen con `<canvas>` y PDF vectorial con un generador propio (D5).
- Sin cambios en el programa de Windows, el formato del proyecto ni el marcador del vídeo.
- Documentación: `docs/documento-funcional.md`, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md` (qué pasa al eliminar un partido de la nube).
