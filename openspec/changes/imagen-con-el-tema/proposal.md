# Proposal

## Why

La imagen que sale de «Compartir imagen» se dibuja siempre con el fondo oscuro, aunque la persona esté viendo la ventana en claro. Quien comparte desde el modo claro recibe una imagen que no se parece a lo que tenía en pantalla, y en un chat o un documento claro queda como un bloque negro.

## What Changes

- **La imagen sigue el tema de la ventana desde la que se pide**: si «Compartir» se abre con la pantalla en modo claro, la imagen se dibuja en claro; si se abre en modo oscuro, en oscuro.
- Los colores de la imagen en claro son los del tema claro de la web (fondo gris claro, tarjeta blanca, texto negro). Los recuadros de los equipos y el círculo del logotipo no cambian.
- El tema se toma al abrir la hoja «Compartir», que es cuando se prepara la imagen. Cambiar el tema después de compartir no altera una imagen ya hecha.
- El PDF no cambia: sigue siendo un A4 en blanco.
- El formato del archivo (PNG) y su nombre no cambian.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `live-scoring`: tema de la imagen compartida.

## Impact

- `web/src/export/match-image.ts` (paleta clara y oscura), `web/src/services/share-files.ts` (recibe el tema) y `web/src/app/share-menu.ts` (lo lee de la pantalla al abrir la hoja).
- Sin cambios en el dominio, la nube ni `renderer/`.
- `docs/documento-funcional.md` (descripción de «Compartir imagen») y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`. Capturas: la imagen de ejemplo no está en `docs/capturas/`, no hay que repetir ninguna.
