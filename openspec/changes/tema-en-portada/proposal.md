# Proposal

## Why

El modo claro u oscuro solo se puede cambiar dentro de anotar y de seguir. Quien abre la web de noche ve una portada que sigue el tema del sistema, entra en el marcador y se encuentra con otro (claro, salvo que lo haya cambiado antes). Conviene poder elegirlo ya en la portada, y que lo elegido allí sea lo que se vea al entrar.

## What Changes

- **Sol/luna en la portada de la web y en el formulario de partido nuevo** (las dos pantallas con cabecera antes de anotar): un botón arriba a la derecha de la cabecera, en la misma fila que el logotipo y «Marcador», cambia entre claro y oscuro. Como en el marcador, el icono es el tema al que se pasa (luna en claro, sol en oscuro).
- **Un solo tema por dispositivo**: la portada, el formulario de partido nuevo, anotar y seguir comparten la misma elección. Lo que se pone en la portada es lo que se ve al entrar en el marcador; dentro del marcador se puede cambiar después con su propio botón, y ese cambio se recuerda también para la portada.
- **Portada y formulario dejan de seguir el sistema**: se ven en claro hasta que se elige otro, como anotar y seguir. Así lo que se ve en la portada coincide siempre con lo que se verá dentro.
- El `.exe` no cambia: su portada son los partidos disputados y sigue el tema del sistema.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `app-home`: tema elegible en la portada de la web.

## Impact

- `web/src/app/app.ts` (botón en la cabecera solo en la portada de la web) y `web/src/styles/shell.css`; se reutiliza `createLiveThemeToggle` y `storage/live-theme.ts`, sin cambios.
- Sin cambios en el dominio, la nube ni `renderer/`.
- `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`. Capturas en la #151.
