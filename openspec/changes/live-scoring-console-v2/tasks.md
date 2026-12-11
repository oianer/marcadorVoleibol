# Tasks

Cada grupo es una incidencia y un PR. Todo PR que cambie una pantalla actualiza `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`. **Las capturas de anotar y seguir no se rehacen aquí**: se hacen en la #151 (grupo 9 de `apple-ios-ui-redesign`), con el resto, tras el ok final de la persona usuaria.

## 1. Dominio y nube: reglas, rehacer, equipos e intercambio

- [x] 1.1 Añadir a `LiveMatch` `rules: MatchRules`, `redo` y `swapped` (D1, D3, D4), con sus valores por defecto al crear y al leer de IndexedDB; `liveLog` usa `rules`; verificar con Vitest que un partido guardado sin esos campos se abre igual que antes
- [x] 1.2 `redoLast` y `canRedo`: `undoLast` apila lo que quita, `redoLast` lo devuelve con su `id` y su hora, y un evento nuevo vacía la pila; pruebas de los escenarios de «Rehacer» (incluido deshacer el primer punto de un set, que se lleva su `set_start`)
- [x] 1.3 `renameTeam`, `recolorTeam` y `toggleSwap`; nombre vacío → `DEFAULT_TEAM_NAMES`; `toggleSwap` no sube la revisión; pruebas
- [x] 1.4 `changeRules` (D1): reescribe el `set_start` en curso, no toca los cerrados, vacía la pila de rehacer y rechaza formatos ya decididos; pruebas de los escenarios de «Ajustes del partido» (meta 21 con 20-18 y con 22-18, mantener o corregir, 2-0 al mejor de 5, set 3 en juego al pasar al mejor de 3)
- [x] 1.5 Nube (D2): `toCloudMatch` con `rules`, sin `redo` ni `swapped`; `parseCloudMatch` acepta `rules` opcional y lo valida; `fromCloudRecord` aplica el valor por defecto; actualizar `live-api.test.ts` y regenerar `api/_lib/server.mjs`; verificar con pruebas que un documento sin `rules` sigue aceptándose
- [x] 1.6 `live-import.ts` pasa `match.rules` al proyecto; prueba del escenario «Reglas cambiadas al anotar»
- [x] 1.7 Pasar `npm test`, `npm run lint` y `npm run build` en `web/`

## 2. Disposición de la pantalla de anotar

- [x] 2.1 Zona sin botones anidados (D6): cabecera con nombre e indicador de saque, área de punto, reloj en lugar de «T. M.» y botón de tiempo muerto «Tiempo muerto · <nombre> · 00:25»; quitar «Saca X · Cambiar» y «¿Quién saca?»; verificar a mano que tocar el nombre o el indicador no suma un punto
- [x] 2.2 Indicador de saque: el apagado cambia el saque jugando y empieza el set entre sets; el activo no hace nada; `aria-pressed` correcto; verificar los escenarios de «Saque» y «Final de set»
- [x] 2.3 «Rehacer» verde junto a «Deshacer», habilitados según `canUndo` y `canRedo`; icono nuevo en `icons.ts`
- [x] 2.4 Icono de intercambiar entre las zonas, que llama a `toggleSwap` y coloca las zonas en el DOM según `swapped`; verificar que tras recargar siguen intercambiadas y que los puntos van al equipo correcto
- [x] 2.5 Cabecera de dos filas en vertical con los huecos del tema (izquierda) y de los ajustes (derecha) reservados para los grupos 3 y 4
- [x] 2.6 Horizontal con columna central (D7), solo iconos en la franja superior; verificar en el navegador a 640 × 360, 740 × 360 y 844 × 390 que todo se ve y se pulsa sin desplazarse, y a 360 × 640, 375 × 812 y 1280 × 800 en vertical y ordenador
- [x] 2.7 Actualizar la especificación y la documentación de la pantalla de anotar; `npm test`, `npm run lint` y `npm run build`

## 3. Tema claro por defecto en anotar y seguir

- [x] 3.1 `.theme-light` en `tokens.css` y preferencia `volleyscore.live-theme` (D5); anotar y seguir en claro por defecto aunque el sistema esté en oscuro; ajustar `:root:has(main.live-main)` y los colores de `live.css` y `follow.css` que daban por hecho el oscuro
- [x] 3.2 Botón luna/sol en el hueco bajo «Volver» de anotar y en seguir; verificar que la elección se recuerda al recargar y vale para las dos pantallas, en claro y en oscuro del sistema
- [x] 3.3 Revisar contraste de zonas, marcas, botones y avisos en los dos temas; actualizar D6 en la documentación; `npm test`, `npm run lint` y `npm run build`

## 4. Renombrar y ajustes del partido

- [x] 4.1 Diálogo de renombrar al tocar el nombre (D8); verificar los escenarios de «Editar equipos»
- [x] 4.2 Hoja de ajustes desde la ruedecita: equipos (nombre y color), formato y reglas por set con los límites de «Sets»; sets cerrados deshabilitados; formatos decididos sin ofrecer; si la meta ya está superada (`rulesOvershoot`), preguntar si mantener lo anotado o corregirlo; verificar los escenarios de «Ajustes del partido» en el navegador
- [x] 4.3 Comprobar con dos pestañas (anotar y seguir) que los cambios de nombre, color y tiempos muertos llegan a seguir en menos de 10 segundos
- [x] 4.4 Exportar un partido con reglas cambiadas, importarlo en el `.exe` y comprobar «Sets» y el marcador de cada set; documentación; `npm test`, `npm run lint` y `npm run build`

## 5. Resumen del partido

- [x] 5.1 Extraer los resultados por set de `follow-view.ts` a un componente común y usarlo en seguir sin cambios visibles
- [x] 5.2 Con el partido terminado, mostrar en anotar el ganador, el resultado en sets y una fila por set, con «Deshacer» y «Volver»; verificar «Reabrir» y que en horizontal cabe sin desplazarse
- [ ] 5.3 Documentación; `npm test`, `npm run lint` y `npm run build`; regenerar el `.exe` con `build.ps1` y `smoke-test.ps1`

## Workflow follow-up

- Implementar antes de la #150 (validación del rediseño); la #150 depende de la última incidencia de este cambio.
- Archivar después de `apple-ios-ui-redesign`, que crea la especificación `interface-design`.
- Estadísticas del partido: cambio posterior, cuando la persona usuaria envíe la captura.
