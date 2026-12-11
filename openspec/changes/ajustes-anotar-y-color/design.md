# Design

## Context

- Cabecera de anotar (`live-view.ts`, `.live-top`): `back`, `themeToggle`, resultado, `settings` y `share`, todos `button--plain`: solo se ve el icono (y el texto en vertical).
- `.live-actions .live-redo` y `.button--destructive` tienen color propio solo en `.theme-light`; en oscuro el fondo tintado al 15 % sobre negro apenas se distingue.
- `createShareDialog` (`live-share.ts`) pone «Cerrar» en `.actions`, alineado a la derecha; `navigator.share({ title, url })` deja a cada aplicación decidir el texto: WhatsApp envía solo el enlace.
- Los colores se eligen con `<input type="color">` en `live-start-view.ts` y `live-settings.ts`. En Android abre el selector del sistema, con «Personalizar», «Establecer» y «Cancelar», que la web no puede cambiar.
- `choiceDialog` y `sheet` (`live-settings.ts`) ya son hojas con estilo iOS.

## Goals / Non-Goals

**Goals:** que todo lo pulsable lo parezca, legibilidad en los dos temas y un selector de color coherente con el resto.

**Non-Goals:** cambiar los selectores de color de escritorio; rediseñar la cabecera; cambiar el contenido del diálogo de compartir más allá de «Cerrar» y el mensaje.

## Decisions

### D1. Botones de la cabecera

Clase `live-top-button` para los cuatro: fondo `--bg-surface-secondary` en círculo para los de solo icono y en cápsula (`--radius-pill`) para los que llevan texto; al pasar por encima (`@media (hover: hover)`), el mismo fondo mezclado con un 8 % de `--text-primary`; al pulsar (`:active`), un 16 % y `--press-scale`. El icono conserva el color de acento. En un móvil no hay «pasar por encima», así que el fondo suave permanente es lo que los distingue de una etiqueta; es el aspecto de los botones de barra de iOS.

Alternativa descartada: fondo solo al pulsar, que en móvil no se ve hasta tocar.

### D2. Sol/luna y ajustes centrados en su hueco

Cuando la cabecera ocupa dos filas, el sol/luna está debajo de «Volver» y los ajustes debajo de «Compartir», más cerca del recuadro de puntos que del botón de arriba. Cada uno MUST quedar centrado en vertical entre el botón de encima y el borde superior del recuadro de puntos: misma distancia arriba y abajo, medida en el navegador, no a ojo. Se consigue con la rejilla de `.live-top` (fila propia con márgenes iguales o `align-self: center` en el hueco), sin mover «Volver», «Compartir», el resultado ni el recuadro. En la franja de una sola línea (horizontal bajo) no hay hueco vertical y no cambia.

### D3. Deshacer y Rehacer en oscuro

Se fijan en los dos temas: fondo del color al 22 % y texto del color sin oscurecer en oscuro (`--status-live`, `--status-success`), y oscurecido como hoy en claro. Contraste mínimo 3:1 del texto con su fondo y con el de la barra; deshabilitados, con la opacidad de siempre, distinguibles de los activos.

### D4. Compartir el enlace para seguir

- «Cerrar» en una fila propia centrada (`justify-content: center`).
- El botón «Compartir» del enlace para seguir llama a `navigator.share({ text })` con `Sigue el partido ${A} – ${B}: ${url}`, sin `url` aparte para que WhatsApp no repita el enlace. Los nombres son los actuales del partido. El enlace de relevo no cambia.

### D5. Tipografía de «Seguir un partido»

Comprobar en el navegador qué elemento (resumen del desplegable, etiqueta, campo o botón) no usa `--font-ui` y corregir la regla, no el elemento suelto. Si la causa es un `font` del navegador en un control fuera de `main`, ampliar la regla común.

### D6. Selector de color propio

Componente `colorPicker(current, title, signal): Promise<Color | null>` que abre una hoja (mismo aspecto que `sheet`):

1. **Hoja principal**: título («Color del local»); rejilla de 12 muestras redondas (incluidos blanco, negro, amarillo, rojo, azul, verde, naranja, morado, rosa, granate, azul marino y gris), con la elegida marcada; debajo, centrado, un botón `button--tinted` con icono de paleta y «Personalizar», en una línea; un separador (`hr`, el mismo filete que las listas); la fila «Color personalizado» con su muestra, que también abre la ventana personalizada; y la barra de botones.
2. **Ventana de color personalizado** (otra hoja encima): área de saturación y brillo, deslizador de tono, muestra del resultado y un campo «Hex» que admite `#RRGGBB`, `RRGGBB` y `#RGB`; al escribir uno válido se mueven el área y el deslizador; uno no válido se marca con `aria-invalid` y deshabilita «Establecer». Área y deslizador funcionan con el dedo, con el ratón y con las flechas del teclado.
3. **Botones**, en las dos: «Cancelar» a la izquierda, `button--destructive` (fondo rojo suave y texto rojo); «Establecer» a la derecha, `button--filled` con la sombra de los botones rellenos. Escape cancela.

El botón que abre el selector es una muestra redonda del color actual con su nombre accesible («Color del local»). Sustituye al `<input type="color">` en `live-start-view.ts` (sigue enviando el valor en el formulario con un `input type="hidden"`) y en `live-settings.ts`.

Alternativa descartada: estilar el `<input type="color">`, imposible porque el diálogo lo dibuja el sistema.

## Risks / Trade-offs

- [Componente con arrastre táctil] → pruebas en Android e iPhone, además de las de Vitest para convertir entre hex y HSV.
- [«Cancelar» en rojo no es la convención de iOS] → lo pide la usuaria; se aplica solo a este selector.
- [El texto compartido depende de cada aplicación] → se verifica en WhatsApp; otras pueden mostrarlo distinto.
