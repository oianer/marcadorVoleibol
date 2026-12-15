# Tasks

Un único grupo: una incidencia y un PR. Depende de las incidencias de `cola-de-videos` (ya fusionadas). Actualiza `docs/documento-funcional.md` y `docs/guia-de-uso.md`, con la captura del panel.

## 1. [SONNET] Arrastrar en «Trabajos pendientes»

- [ ] 1.1 `VideoJobs.move_to(job_id, place)` atómico bajo el cerrojo, con `move` basado en él, y `move_video_to` en el puente (A1). Pruebas: del último al primero, puesto fuera de rango, trabajo que ya ha empezado, el que está en marcha y los terminados no se mueven, orden guardado al cerrar y reabrir
- [ ] 1.2 `desktop.ts`: `moveVideoTo`. Prueba con el puente falso
- [ ] 1.3 `queue-panel.ts`: asa en los que esperan, arrastre con punteros, línea de destino limitada a los que esperan, desplazamiento automático, `Esc` y soltar fuera cancelan, sondeo en suspenso durante el arrastre, aviso del nuevo puesto y de «ya no se puede mover» (A2). Pruebas de componentes con eventos de puntero simulados
- [ ] 1.4 Verificar en el `.exe` de desarrollo con cinco trabajos cortos: arrastrar con ratón (y con el dedo si hay pantalla táctil), que se generan en el nuevo orden, y que «Subir» y «Bajar» siguen funcionando; claro y oscuro
- [ ] 1.5 Documentación: arrastrar en el panel en `documento-funcional.md` y `guia-de-uso.md`; captura del panel con el asa
- [ ] 1.6 `pytest`, `ruff`, `npm test`, `npm run lint` y `npm run build`

## Workflow follow-up

- Regenerar el `.exe` tras fusionar.
- Archivar después de `cola-de-videos`, porque añade un requisito a su especificación `video-queue`.
