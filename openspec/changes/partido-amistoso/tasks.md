# Tasks

Cada grupo es una incidencia y un PR. Los grupos 2 y 3 dependen del 1 y son independientes entre sí. El 2 va además después del grupo 2 de `retoques-del-estudio`, porque cambia las mismas pantallas de «Partido» y «Sets». Todo PR que cambie algo visible actualiza `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`, con sus capturas. El `.exe` se regenera tras fusionar el grupo 2.

## 1. Dominio, formato y servidor

- [x] 1.1 `BestOf` con `'friendly'`, regla común en `rules.sets` y `setRules` para cualquier set; reglas por defecto del amistoso (D1)
- [x] 1.2 `set_end` válido en un amistoso con cualquier marcador salvo 0-0 (`set_end_empty`); set empatado sin ganador que cuenta como jugado; 3 y 5 sin cambios (D2)
- [x] 1.3 Evento `match_end`: válido solo en un amistoso y entre sets, ignorado con motivo en otro caso; partido terminado, ganador por mayoría o empate (`winner: null`) (D3, D4)
- [x] 1.4 Partido en directo: `closeSet` con cualquier marcador y set empatado, fin del partido, deshacer y empate en `live-match.ts`, `live-summary.ts` y `live-cloud.ts` (D2-D4)
- [x] 1.5 Validación del estado inicial de un amistoso: set de 1 a 99, sets ganados que sumen como mucho uno menos y resultados anteriores empatados (D5)
- [x] 1.6 Servidor: aceptar el amistoso y el nuevo evento; regenerar `api/_lib/server.mjs` (D1)
- [x] 1.7 Versión 4 del paquete en la web y en el renderer (que acepta la 3 y la 4); exportar con la 3 lo que no es un amistoso; migración de 3 a 4 sin cambios; lectura del amistoso al importar y desde un partido de la web (D6)
- [x] 1.8 Marcador del vídeo: partido terminado y letrero desde `match_end`, con los colores generales si hay empate; set empatado sin ganador resaltado en los resultados (D4)
- [x] 1.9 Pruebas del dominio para 3, 5 y amistoso: fin, empate, deshacer, eventos fuera de sitio, paquetes de la versión 3 y 4; `npm test`, `npm run lint`, `npm run build` en `web/` y `pytest`, `ruff` en `renderer/`

## 2. Estudio

- [x] 2.1 «Partido › Formato» con «Amistoso»; cambios de formato validados (D5)
- [x] 2.2 «Sets»: texto de las reglas del amistoso, «Todos los sets» con otras reglas y estado inicial libre (D5)
- [x] 2.3 «Marcador»: «Finalizar set» con cualquier marcador salvo 0-0 y aviso de cierre en empate; pregunta «¿Partido terminado?»; «Terminar partido» en el descanso con confirmación (D2, D3)
- [x] 2.4 «Cronología»: «Fin del partido» con su descripción, editable, eliminable y señalado si queda fuera de sitio
- [x] 2.5 Verificar en el `.exe` un amistoso con un set cortado, un set empatado, uno terminado en empate y uno con 3 y 5 que siga igual; vídeo generado con el letrero
- [x] 2.6 Documentación (`documento-funcional.md`, `guia-de-uso.md`) y capturas `exe-04`, `exe-10`, `exe-16` y la nueva de la pregunta
- [ ] 2.7 `npm test`, `npm run lint` y `npm run build` en `web/`; regenerar el `.exe` tras fusionar

## 3. Anotar y seguir

- [ ] 3.1 Formulario de inicio con «Amistoso» (D5)
- [ ] 3.2 «Cerrar set» en la cabecera, con confirmación y aviso de cierre en empate (D2)
- [ ] 3.3 Pregunta «¿Partido terminado?», «Terminar partido» en el descanso y «Deshacer» del fin (D3)
- [ ] 3.4 Set empatado en los parciales y empate en la ventana de fin, el título, el resumen, las estadísticas, la imagen compartida y los partidos anteriores (D4)
- [ ] 3.5 «Seguir» con un amistoso en juego y terminado, en vertical y horizontal
- [ ] 3.6 Verificar en el móvil un amistoso completo, compartido y seguido desde otro dispositivo
- [ ] 3.7 Documentación (`documento-funcional.md`, `guia-de-uso.md`, `problemas-frecuentes.md` por la versión en caché) y capturas `web-03`, `web-09`, `web-14`, `web-16` y la nueva de la pregunta
- [ ] 3.8 `npm test`, `npm run lint` y `npm run build` en `web/`
