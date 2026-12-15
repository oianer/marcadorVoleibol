# Proposal

## Why

En el panel «Trabajos pendientes» el orden de los vídeos que esperan solo se cambia con «Subir» y «Bajar», un puesto cada vez. Para pasar el último de cinco al primero hay que pulsar cuatro veces; arrastrarlo es lo que cualquiera intenta primero.

## What Changes

- Los trabajos que esperan se pueden **arrastrar** a otro puesto entre los que esperan, con ratón, dedo o lápiz, desde un asa a la izquierda de cada uno.
- Mientras se arrastra, una línea indica dónde quedará y la lista se desplaza sola si se acerca al borde. `Esc` cancela el arrastre y lo deja donde estaba.
- El que está en marcha y los terminados no se pueden arrastrar ni recibir ninguno por encima o en medio.
- «Subir» y «Bajar» se mantienen, para el teclado y los lectores de pantalla, y el aviso del nuevo puesto es el mismo.
- Si el trabajo arrastrado empieza a generarse antes de soltarlo, no se mueve y se avisa, igual que con «Subir».
- **Interno**: el puente gana `move_video_to(job_id, place)` para mover a un puesto concreto en un solo paso, sin varias llamadas seguidas.

## Capabilities

### New Capabilities

_(ninguna)_

### Modified Capabilities

- `video-queue`: añade cambiar el orden arrastrando, además de con «Subir» y «Bajar».

## Impact

- `renderer/src/volleyscore_renderer/video_job.py` (`move_to`) y `bridge.py` (`move_video_to`), con pruebas.
- `web/src/services/desktop.ts` (`moveVideoTo`) y `web/src/components/queue-panel.ts` (asa, arrastre con eventos de puntero, indicador, desplazamiento y `Esc`), con pruebas.
- Depende de `cola-de-videos`: su especificación `video-queue` aún no está archivada (falta la verificación 4.5). Este cambio se archiva después de él.
- `docs/documento-funcional.md`, `docs/guia-de-uso.md` y la captura del panel.
