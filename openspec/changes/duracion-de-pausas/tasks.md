# Tasks

Un solo grupo: una incidencia y un PR. Todo PR que cambie algo visible actualiza `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`, con sus capturas.

## 1. Duración de las pausas

- [ ] 1.1 `pauses` opcional en `LiveMatch` y `ScoredMatch`, `matchPauses` con 30 s y 3 min por defecto; `timeoutCountdown` y `setBreakCountdown` la usan (P1, P3). Pruebas en `live-match.test.ts`: por defecto, duraciones cambiadas y cambio con una cuenta en marcha (00:50)
- [ ] 1.2 `LiveSettings` con las pausas; `applySettings` las guarda en la misma revisión sin vaciar lo que se puede rehacer, y no guarda nada si son las de por defecto (P1, P5). Pruebas de `applySettings`
- [ ] 1.3 Nube: `toCloudMatch` y `parseCloudMatch` con `pauses` opcional y rangos validados; un partido sin `pauses` se lee igual que hoy; regenerar `api/_lib/server.mjs` (P2). Pruebas del analizador y de `live-api.test.ts`
- [ ] 1.4 Ajustes del partido: apartado plegado «Pausas», cerrado al abrir, con «Tiempo muerto» (s) y «Descanso» (min), validados al guardar con el aviso del valor no válido (P4). Verificar en el navegador, en vertical y en horizontal, en claro y en oscuro
- [ ] 1.5 Verificar en el navegador: cuentas atrás con 60 s y 5 min, recarga, cambio con una cuenta en marcha y tomar el control desde otro dispositivo
- [ ] 1.6 Documentación: tabla de «Ajustes del partido» y párrafo de las cuentas atrás en `docs/documento-funcional.md`; `docs/guia-de-uso.md` si les afecta; captura nueva de los ajustes con «Pausas» abierto
- [ ] 1.7 `npm test`, `npm run lint` y `npm run build` en `web/`

## Workflow follow-up

- Archivar `live-scoring-console-v2` antes que este cambio, porque los dos modifican «Cuentas atrás».
- Regenerar el `.exe` tras fusionar, según la costumbre del proyecto.
