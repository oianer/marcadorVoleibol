# Proposal

## Why

Para poner el marcador a un vídeo hay que usar dos programas: preparar el proyecto en la web, exportar un ZIP y abrirlo en el de Windows. Si además hay que ver el vídeo mientras se anota, la web sobra: todo puede hacerse en el equipo donde está el vídeo.

## What Changes

- **BREAKING**: el programa de Windows pasa a ser la aplicación completa, **VolleyScore**: proyectos, equipos, sets, marcador, cronología, diseño y generación del vídeo, en una sola ventana. Sustituye a la ventana de VolleyScore Renderer.
- El vídeo se elige una vez por proyecto y se recuerda. Sirve para verlo y para generar el resultado.
- **Reproductor** con el marcador encima, del que se toman los tiempos. Estaba previsto para la web en `marcador-tiempos-muertos-y-posicion`.
- El vídeo se genera desde el proyecto abierto, sin exportar ningún ZIP. El ZIP queda como copia de seguridad y para traer partidos anotados en la web.
- Los proyectos se guardan en el disco, no en un navegador.
- **BREAKING**: desaparece el MOV transparente, que no se usa. La #47 deja de tener sentido.
- **La web se congela**: sigue publicada como está y sus ZIP se pueden importar, pero no recibe cambios.

Las especificaciones pasan a describir la aplicación de escritorio.

Fuera de alcance: evolucionar la web (anotar durante el partido), incorporar los puntos de un ZIP a un proyecto ya existente, instalador, actualización automática, editar el vídeo y convertir los que no se puedan reproducir.

## Capabilities

### New Capabilities

- `video-playback`: ver el vídeo del proyecto con el marcador encima, completar tiempos e ir a un evento.

### Modified Capabilities

Están definidas en cambios aún sin archivar.

- `windows-desktop-app`: la aplicación completa, el vídeo del proyecto y la generación desde él.
- `project-management`: guardado en disco, secciones y privacidad.
- `project-import-export`: traer un partido anotado en la web.
- `renderer-project-reader`: se comprueba el proyecto abierto, no un ZIP elegido.
- `transparent-overlay-generation`: sin MOV.
- `event-timeline`: el vídeo como origen de los tiempos.
- `scoreboard-designer`: vista previa sobre el vídeo.

## Impact

- **Código**: se conserva casi todo. La interfaz de `web/` se incluye en el ejecutable y el motor de `renderer/` sigue generando el vídeo. Se elimina la ventana de Tkinter.
- **Dependencias**: `pywebview` (BSD). Necesita WebView2, incluido en Windows 11 y en casi todos los Windows 10.
- **Datos**: los proyectos de la web no aparecen solos en la aplicación; se exportan e importan.
- **Publicación**: la v1.0.0 será esta aplicación.
