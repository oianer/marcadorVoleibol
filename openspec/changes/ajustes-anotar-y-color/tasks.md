# Tasks

Cada grupo es una incidencia y un PR. Todo PR actualiza `docs/documento-funcional.md` y, si le afecta, `docs/guia-de-uso.md`. **Las capturas se hacen en la #151**, con el resto.

## 1. Cabecera y contraste al anotar

- [x] 1.1 Botones de la cabecera con fondo, estado al pasar por encima y al pulsar (D1)
- [x] 1.2 Sol/luna y ajustes centrados en vertical entre el botón de arriba y el recuadro de puntos (D2); medir las dos distancias en el navegador
- [x] 1.3 Deshacer y Rehacer en oscuro (D3)
- [x] 1.4 Verificar «Botones de la cabecera» y «Deshacer y Rehacer en los dos temas» a 640 × 360 y 360 × 640, en claro y oscuro, también con el partido terminado
- [x] 1.5 Documentación; `npm test`, `npm run lint` y `npm run build` en `web/`

## 2. Compartir y portada

- [ ] 2.1 «Cerrar» centrado y mensaje «Sigue el partido…» (D4); verificar en WhatsApp desde Android que el enlace sale una vez
- [ ] 2.2 Encontrar y corregir la tipografía de «Seguir un partido» (D5); verificar en Chrome de Android y Safari de iPhone
- [ ] 2.3 Documentación; `npm test`, `npm run lint` y `npm run build`

## 3. Selector de color propio

- [ ] 3.1 Conversión hex ⇄ HSV y lectura de `#RGB`/`#RRGGBB` con pruebas de Vitest
- [ ] 3.2 `components/color-picker.ts`: hoja principal, ventana personalizada y botones (D6); icono de paleta en `icons.ts`
- [ ] 3.3 Usarlo en `live-start-view.ts` y `live-settings.ts`
- [ ] 3.4 Verificar los escenarios de «Elegir el color de un equipo» en Android, iPhone y ordenador (ratón y teclado), en claro y oscuro
- [ ] 3.5 Documentación; `npm test`, `npm run lint` y `npm run build`
