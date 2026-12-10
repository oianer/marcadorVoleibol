# Proposal

## Why

La web se publica ya en `marcador.rotamos.es`, pero sigue llamándose VolleyScore y no lleva la marca Rotamos. Además, la portada mezcla en una sola página larga el marcador en directo, la creación, la importación y la lista de proyectos, y cuesta ver por dónde empezar.

## What Changes

- El nombre visible pasa a ser **«Marcador»**, en la web y en el `.exe`: cabecera, títulos, versión, mensajes y `LEEME.txt`.
- Logotipo de Rotamos en la cabecera; favicon de Rotamos en la web e icono de Rotamos en el `.exe`.
- Desaparece el botón «Inicio» de la cabecera: se vuelve al inicio pulsando el nombre.
- Portada de la web con tres botones:
  - **Anotar un partido en directo**, que lleva a la pantalla de anotar.
  - **Seguir un partido**, que despliega ahí mismo el campo del código.
  - **Crear un marcador de un partido ya disputado**, que lleva a una pantalla propia.
- Pantalla de partido disputado con tres botones que despliegan su contenido: **Nuevo proyecto**, **Importar proyecto** (ZIP o código) y **Abrir proyecto existente**. Es la portada del `.exe`, que no anota en directo.
- Los partidos anotados en el dispositivo, para continuarlos o eliminarlos, pasan de la portada a la pantalla de anotar.

No cambian: el nombre `VolleyScore.exe` y del ZIP de descarga, la carpeta `%LOCALAPPDATA%\VolleyScore`, el formato de los paquetes, los datos guardados en el navegador, las direcciones de anotar, seguir y proyecto, ni la pestaña «Marcador» de un proyecto.

## Capabilities

### New Capabilities

- `app-home`: nombre y marca de la aplicación, portada, entradas a cada tarea y vuelta al inicio.

### Modified Capabilities

- `project-management`: la lista de proyectos se muestra al pulsar «Abrir proyecto existente», y al inicio se vuelve pulsando el nombre.
- `windows-desktop-app`: el pie de versión dice «Marcador».

## Impact

- `web/`: cabecera y rutas (`app.ts`, `routes.ts`), portada (`home-view.ts`, `live-home.ts`), pantalla de anotar (`live-start-view.ts`), nombre (`app-info.ts`, `index.html`), estilos e imágenes nuevas.
- `renderer/`: título de la ventana y mensajes, icono en `build.ps1` y `bundle/LEEME.txt`. Hay que regenerar el `.exe`.
- Sin cambios en `api/`, en la base de datos ni en dependencias.
