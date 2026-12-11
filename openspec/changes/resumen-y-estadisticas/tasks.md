# Tasks

Cada grupo es una incidencia y un PR. Todo PR actualiza `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`. **Las capturas de anotar y seguir se hacen en la #151**, con el resto.

## 1. Estadísticas a partir del registro

- [x] 1.1 `domain/match-stats.ts` con `matchStats` (D1): inicio, duración total, y por set resultado, ganador, duración y columnas (punto, tiempo muerto, corrección)
- [x] 1.2 Pruebas con Vitest: 3 sets con tiempos muertos, corrección de marcador, set a 15, partido a medias sin `set_end`, duraciones de más de una hora
- [x] 1.3 `npm test`, `npm run lint` y `npm run build` en `web/`

## 2. Ventana de fin de partido

- [x] 2.1 Componente de la ventana (D3) con recuadros de color, sets y parciales; iconos de estadísticas y compartir en `icons.ts`
- [x] 2.2 Usarlo al anotar en lugar de `.live-summary`; verificar los escenarios de «Ventana de fin de partido», en horizontal y vertical, claro y oscuro
- [x] 2.3 Usarlo al seguir con el partido terminado (D4); verificar «Enlace pasado durante el partido», «Partido en juego» y «Partido eliminado o caducado»
- [x] 2.4 Los botones quedan visibles; «Estadísticas» y «Compartir» se conectan en los grupos 3 y 4
- [x] 2.5 Documentación; `npm test`, `npm run lint` y `npm run build`

## 3. Pantalla «Estadísticas»

- [x] 3.1 Rutas `#/anotar/<id>/estadisticas` y `#/ver/<código>/estadisticas` en `routes.ts`, con pruebas; al seguir, leer `/api/log/<código>` una vez
- [x] 3.2 Barra con «Volver» y compartir, cabecera con fecha, hora, duración y resultado (D2)
- [x] 3.3 Tarjeta de sets con tanteos finales fijos y franja deslizante de dos filas; reloj de tiempo muerto; tabla accesible
- [x] 3.4 Verificar en el navegador los escenarios de «Estadísticas del partido» y «Set deslizante» a 640 × 360 y 360 × 640, en claro y oscuro, con un set de 26-24 y tiempos muertos de los dos equipos
- [x] 3.5 Documentación; `npm test`, `npm run lint` y `npm run build`

## 4. Compartir imagen, PDF e historial

- [x] 4.1 Menú «Compartir» (D6) con iconos de cámara, documento y enlace, en la ventana de fin y en «Estadísticas»
- [x] 4.2 Imagen PNG en `<canvas>` (D5) con logotipo y «Marcador · Rotamos»; prueba de que se genera sin conexión
- [x] 4.3 `export/pdf-writer.ts` mínimo y el PDF del partido (D5); prueba con Vitest de que el archivo empieza por `%PDF-`, tiene tabla `xref` válida y una página por cada bloque que no cabe
- [x] 4.4 «Compartir historial» con el enlace `/v/<código>` (D4), deshabilitado sin código
- [x] 4.5 Verificar en Android y en iPhone que se abre el menú del sistema con la imagen y el PDF, y que el PDF se ve bien en el visor del móvil; en el ordenador, que se descargan
- [x] 4.6 Documentación; `npm test`, `npm run lint` y `npm run build`

## 5. Partidos terminados y borrar de la nube

- [ ] 5.1 `DELETE /api/matches/<id>` (D7) en `live-api.ts`, `live-router.ts` y `api/`; pruebas: borra las tres claves, rechaza secreto falso y dispositivo sin control con la misma respuesta, respeta el límite de peticiones
- [ ] 5.2 Cliente en `live-cloud-client.ts` y «Eliminar» con confirmación, sin conexión y sin control (D7); verificar los escenarios de «Eliminar de la nube» y de «Partidos terminados en "Partidos anteriores"»
- [ ] 5.3 Fila de partido terminado (D8): resultado con recuadros como enlace al historial y compartir el enlace
- [ ] 5.4 Documentación, también `docs/problemas-frecuentes.md` (un enlace que deja de funcionar al eliminar); `npm test`, `npm run lint` y `npm run build`
