# Tasks

Cada grupo es una incidencia y un PR, con el PR #170 ya fusionado. Todo PR actualiza `docs/documento-funcional.md`. **Las capturas de anotar y seguir se hacen en la #151**, con el resto.

## 1. Colores de los equipos en anotar y seguir

- [x] 1.1 Poner `--on-team` y `--on-team-inverse` en las tarjetas de anotar y seguir y usarlas en el borde y la pastilla «Saque» (D1); verificar con equipos blanco, amarillo y azul oscuro, en claro y en oscuro, sacando y sin sacar
- [x] 1.2 Componente de recuadros de sets (D2) en la cabecera de anotar, en el orden de las tarjetas; verificar los escenarios de «Resultado en sets con el color de cada equipo» en vertical y horizontal, a 360 × 640 y 640 × 360 sin desplazarse
- [x] 1.3 El mismo componente en seguir; verificar los escenarios de «Colores de los equipos al seguir»
- [x] 1.4 Centrar los puntos en la tarjeta de anotar (D4); verificar los escenarios de «Puntos centrados en la tarjeta»
- [x] 1.5 Documentación; `npm test`, `npm run lint` y `npm run build` en `web/`

## 2. Preguntar «¿Cerrar set?»

- [x] 2.1 Ampliar `choiceDialog` con título y texto de cancelar, sin cambiar los diálogos actuales
- [x] 2.2 Abrir la pregunta al ganarse un set (D3); verificar en el navegador los escenarios de «Final de set», incluidos rehacer, recargar y el set que decide el partido
- [x] 2.3 Documentación; `npm test`, `npm run lint` y `npm run build` en `web/`

## Workflow follow-up

- Archivar después de `live-scoring-console-v2`, que también modifica «Final de set».
