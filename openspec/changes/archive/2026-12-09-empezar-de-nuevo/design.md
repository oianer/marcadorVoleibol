# Design

## Context

Ver proposal.md. Estado actual:

- Los eventos se cambian con `ProjectStore.updateEvents`, que guarda la versión anterior en el historial de deshacer, por proyecto y durante la sesión.
- El cronómetro vive en la vista (`stopwatches`, por proyecto y hasta recargar) y no forma parte del historial.
- El marcador se calcula siempre de la configuración y los eventos (`currentState`): sin eventos, no hay set en juego y se propone el set inicial de Sets.

## Decisions

### E1. Una lista vacía con `updateEvents`

Empezar de nuevo es `updateEvents(() => [])`: se guarda como un cambio más y «Deshacer» lo revierte sin casos nuevos. No se toca nada más del proyecto.

### E2. Deshacer no restaura el cronómetro

Al deshacer vuelven los eventos y el cronómetro sigue a cero. Su valor anterior ya no correspondería al vídeo, porque mientras tanto pasa el tiempo real; con el vídeo abierto, además, no se usa. Si se quiere seguir con el cronómetro, se ajusta con «Ajustar a». La guía lo indica.

Alternativa descartada: meter el cronómetro en el historial. Mezclaría un estado de la vista, que no se guarda, con el del proyecto.

### E3. «Poner a cero» pregunta solo si hay eventos

Con eventos, un diálogo ofrece «Solo el cronómetro» y «Empezar de nuevo» (y Cancelar). «Empezar de nuevo» desde ahí no vuelve a pedir confirmación: el diálogo ya dice cuántos eventos se borran. El botón «Empezar de nuevo» se desactiva sin eventos.
