# Proposal

## Why

Con el uso en móvil han salido detalles que rompen la coherencia con el estilo iOS de la web: iconos de la cabecera de anotar que parecen etiquetas, «Deshacer» y «Rehacer» poco visibles en oscuro, el botón «Cerrar» de compartir descentrado, un texto con otra tipografía en la portada y, sobre todo, el selector de color del sistema en Android, con «Personalizar» partido en dos líneas y botones sin forma de botón. Además, el mensaje que se envía por WhatsApp al compartir el enlace para seguir no dice de qué partido se trata.

## What Changes

- **Cabecera de anotar**: «Volver», «Compartir», el sol/luna y los ajustes con forma de botón visible (fondo suave siempre, más marcado al pasar por encima y al pulsar); el sol/luna y los ajustes, centrados en vertical entre «Volver» o «Compartir» y el recuadro de puntos.
- **Deshacer y Rehacer** legibles en oscuro, con el mismo rojo y verde que en claro.
- **Compartir el partido**: «Cerrar» centrado; el mensaje al compartir el enlace para seguir dice «Sigue el partido <Local> – <Visitante>: <enlace>».
- **Portada**: lo que despliega «Seguir un partido» usa la misma tipografía que el resto.
- **Selector de color propio**, igual al empezar un partido y en los ajustes (engranaje): muestras de color; «Personalizar» como botón centrado con icono de paleta; separado por una línea, «Color personalizado» con su muestra; «Cancelar» a la izquierda en rojo y «Establecer» a la derecha como botón relleno con sombra. La ventana de color personalizado admite escribir el valor hexadecimal (`#RRGGBB` o `#RGB`) y tiene los mismos botones.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `live-scoring`: cabecera, deshacer/rehacer en oscuro y selector de color al anotar.
- `live-sharing`: diálogo y mensaje de compartir el enlace para seguir.
- `app-home`: tipografía de «Seguir un partido».

## Impact

- `web/src/app/live-view.ts`, `live-share.ts`, `live-start-view.ts`, `home-view.ts`; `web/src/components/live-settings.ts`, `live-theme-toggle.ts`, `icons.ts` y un componente nuevo `color-picker.ts`.
- `web/src/styles/live.css`, `components.css` y, si hace falta, `shell.css`.
- Los selectores de color de las pantallas del proyecto (equipos, diseño), de escritorio, no cambian.
- Sin cambios en el dominio, la nube ni `renderer/`.
- `docs/documento-funcional.md` y `docs/guia-de-uso.md`. Capturas en la #151.
