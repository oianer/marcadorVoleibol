# Proposal

## Why

Los partidos anotados en directo viven en la nube 30 días desde su último cambio; al caducar dejan de aparecer en «Partidos anteriores» y se eliminan del dispositivo. Quien anota necesita poder conservarlos antes, sin depender de la nube, y pasarlos a otra persona (por ejemplo, a quien hará el vídeo).

## What Changes

- En «Partidos anteriores», junto a cada partido, dos botones solo con icono: **descargar** (guarda el partido en un archivo en el dispositivo) y **compartir** (abre el menú de compartir del sistema con ese archivo).
- El archivo es el ZIP de proyecto que ya exporta la web y que la aplicación de Windows ya importa: el partido entero, con equipos, colores, reglas y eventos (sin tiempos de vídeo).
- Sin textos explicativos: el nombre de cada botón va solo en su `aria-label`.
- Si el navegador no puede compartir archivos, no se muestra el botón de compartir.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `app-home`: se añade un requisito para guardar y compartir cada partido de «Partidos anteriores».

## Impact

- `web/src/app/live-match-list.ts`: los dos botones en cada fila.
- `web/src/components/icons.ts`: icono de descargar (el de compartir ya existe).
- Reutiliza `projectsFromLiveMatch` (`live-import.ts`), `exportProject` y `exportFileName` (`export-project.ts`) y `saveCopy` (`save-copy.ts`).
- Sin cambios en la nube, el formato del proyecto ni `renderer/`.
- Documentación: `docs/documento-funcional.md` y `docs/guia-de-uso.md` (cómo llevar el archivo a la aplicación de Windows).
