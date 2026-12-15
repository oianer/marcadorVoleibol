# Proposal

## Why

Al crear un proyecto, lo primero que se hace es cargar los escudos y, después, buscar a mano los colores de cada equipo para que el marcador case con ellos. Es lento, rara vez queda exacto y, cuando los dos equipos visten parecido, el marcador no deja distinguirlos.

## What Changes

- **Colores sugeridos al cargar un escudo**: al cargar o sustituir el escudo de un equipo, sus colores principal, secundario y de texto se rellenan solos con los del escudo: el principal, el color más representativo; el secundario, otro del escudo que combine y se distinga del principal; y el de texto, el que mejor se lea sobre el principal. Se pueden cambiar después como hoy.
- **Paleta del escudo**: junto a los colores del equipo aparece una fila con los colores sacados del escudo (hasta seis) para elegir uno con un toque, sin el selector.
- **Deshacer**: tras rellenarse, un aviso breve «Colores tomados del escudo» con «Deshacer», que devuelve los que había.
- **Equipos distinguibles**: si el principal sugerido se parece demasiado al del otro equipo, se usa otro color del escudo que se distinga; si el escudo no tiene ninguno, se aclara u oscurece el principal hasta distinguirse, y el aviso lo dice. Si los colores se eligen a mano y se parecen demasiado, se avisa con «Diferenciar», que aplica esa misma regla.
- **Escudos sin color** (blanco y negro, grises): se sugieren igualmente su color dominante y el de contraste.
- **Proyectos existentes**: no cambian sus colores; se ofrece «Tomar colores del escudo» en los equipos que tienen escudo.

## Capabilities

### New Capabilities

_(ninguna)_

### Modified Capabilities

- `team-management`: nuevos requisitos de colores sugeridos a partir del escudo, paleta del escudo y distinción entre los dos equipos.

## Impact

- `web/src/domain/`: módulo puro nuevo para extraer la paleta de un mapa de píxeles y elegir principal, secundario y texto; distancia perceptual entre colores; reutiliza `readable-color.ts`.
- `web/src/services/logo-loader.ts`: devolver, además del PNG, los píxeles reducidos para la paleta.
- `web/src/app/teams-view.ts` y `components/color-picker.ts`: paleta, aviso con «Deshacer», «Diferenciar» y «Tomar colores del escudo».
- Sin cambios en el formato del proyecto, el paquete ni el renderer: solo cambia qué colores se guardan.
- `docs/documento-funcional.md`, `docs/guia-de-uso.md` y captura de «Equipos».
