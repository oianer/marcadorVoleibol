# Proposal

## Why

Un marcador anotado en la web solo se puede importar desde la pantalla de inicio, y siempre crea un proyecto nuevo. Quien ya tiene un proyecto empezado (equipos, alineaciones, diseño del marcador, vídeo) no puede incorporarle después la anotación sin rehacer ese trabajo. Además, el código del partido hay que sacarlo a mano del enlace que se ha compartido.

Es la versión **1.2.1**.

## What Changes

- Botón **Importar marcador**, con icono de importación, junto a **Modificar diseño** en las pestañas **Marcador** y **Cronología**. Despliega la importación desde un ZIP y desde un partido en directo, como en la pantalla de inicio.
- La importación se hace **sobre el proyecto abierto**: sustituye la anotación (eventos, estado inicial y reglas) y conserva diseño, vídeo, datos del partido, escudos y alineaciones.
- Antes de importar se pide confirmación, donde se puede intercambiar los equipos y elegir si se traen también los nombres y colores del partido importado.
- De un partido en directo se importa en el proyecto el partido entero o **un** set.
- En la pantalla de inicio y en el proyecto, un único campo admite el **código o el enlace** del partido.
- El botón **Buscar** queda centrado en la zona de importación del partido en directo.
- Versión 1.2.1 del ejecutable.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `project-import-export`: importar la anotación en un proyecto abierto y admitir el enlace del partido además del código.

## Impact

- Solo `web/` (la interfaz del `.exe`): `components/player-panel.ts`, `components/import-form.ts`, `components/live-import-form.ts`, `components/icons.ts`, `domain/`, `import/` y estilos.
- Sin cambios en el servidor, en la API ni en el formato del ZIP o del proyecto.
- El botón aparece donde está **Modificar diseño**, que es el panel del vídeo del ejecutable.
- `docs/documento-funcional.md`, capturas, `docs/guia-de-uso.md`, `renderer/bundle/notas.md` y `__version__`.
