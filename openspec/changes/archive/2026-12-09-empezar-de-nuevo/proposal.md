# Proposal

## Why

En la prueba del 2026-12-08 se anotó mal un punto y se quiso volver a empezar. «Poner a cero» solo reinicia el cronómetro y la cronología se conserva: al anotar de nuevo, los tiempos muertos ya pedidos seguían contando y los eventos nuevos tenían tiempos anteriores a los viejos, lo que impidió generar el vídeo (#92).

## What Changes

- Botón **Empezar de nuevo** en Marcador: tras confirmar, indicando cuántos eventos se borran, vacía la cronología y pone el cronómetro a cero. Equipos, sets, diseños, presentación y vídeo elegido se conservan; la vista queda como en un proyecto recién creado.
- **Deshacer** lo revierte como cualquier otro cambio de la cronología. El cronómetro no vuelve a como estaba.
- **Poner a cero**, con eventos anotados, pregunta: «Solo el cronómetro» o «Empezar de nuevo». Sin eventos, pone a cero sin preguntar, como ahora.
- La guía de uso explica cómo corregir un punto sin empezar de nuevo y cuándo empezar de nuevo.

Fuera de alcance: borrar solo los eventos de un set y conservar el historial de deshacer entre sesiones.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `scoring-and-events`: empezar de nuevo la anotación.
- `event-timeline`: «Poner a cero» con eventos anotados.

## Impact

- **Web**: vista del marcador (`web/src/app/scoreboard-view.ts`) y lista de eventos (`web/src/domain/event-list.ts`).
- **Renderer y formato**: ninguno.
- **Documentación**: la guía de uso.
