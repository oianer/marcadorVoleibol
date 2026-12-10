# Proposal

## Why

Hoy el marcador se anota en casa viendo la grabación entera. Durante el partido hay siempre algún padre o madre con el móvil libre: si anota allí cada punto, en casa solo queda ajustar los tiempos al vídeo. Y las familias que no están en el polideportivo podrían seguir el resultado en directo.

## What Changes

- **Anotar en el móvil**: una pantalla web, en horizontal, con dos zonas grandes para sumar puntos, el saque visible y corregible, tiempos muertos, deshacer y cierre de set con confirmación. Antes de empezar solo se piden el nombre y el color de cada equipo, si se juega a 3 o 5 sets y quién saca. Funciona sin cobertura: cada toque se guarda en el móvil, con su hora real, y se envía cuando hay red.
- **Partido en la nube, sin cuentas**: al crear el partido se obtienen un enlace de edición secreto y un código de lectura. Quien abre el enlace de edición en otro móvil toma el control y el anterior pasa a solo lectura. Los partidos se borran 30 días después de su última modificación.
- **Seguir en directo**: con el código, una página muestra equipos, marcador, sets, tiempos muertos y saque, y cuánto hace que se actualizó. No muestra nombres de jugadoras.
- **Importar en la aplicación de escritorio por código**: se elige importar el partido entero o los sets que se quieran, un proyecto por set, con su estado inicial calculado. Necesita conexión; la importación de ZIP sigue igual. Desde ese momento el proyecto es local: lo que se corrija en el escritorio no vuelve a la nube.
- **Sincronizar con el vídeo**: los eventos importados llevan la hora real, no el tiempo de vídeo. Se fija qué momento del vídeo corresponde a un evento y el resto se calcula a partir de él.
- **La web publicada se actualiza** a la versión actual, con la anotación en el móvil como entrada visible. Deja de estar congelada.

Es la v1.1.0 y se implementa después de publicar la v1.0.0.

Fuera de alcance: varias personas anotando a la vez, cuentas de usuario, enviar a la nube lo corregido en el escritorio, estadísticas, rotaciones y sustituciones, cronómetro de partido, notificaciones a las familias y leer la hora de inicio del archivo de vídeo para sincronizar sin intervención.

## Capabilities

### New Capabilities

- `live-scoring`: anotar un partido en el móvil mientras se juega, sin conexión garantizada, y pasar el control a otro móvil.
- `live-sharing`: guardar el partido en la nube sin cuentas, con enlace de edición y código de lectura, seguimiento en directo y borrado automático.

### Modified Capabilities

- `project-import-export`: importar en la aplicación un partido de la nube por código, entero o por sets.
- `event-timeline`: dar tiempo de vídeo a los eventos que solo tienen hora real, a partir de un evento situado en el vídeo.

## Impact

- **Interfaz** (`web/`, también dentro del ejecutable): pantallas de anotar y de seguir en directo pensadas para móvil, cola de envío, importar por código, elegir sets y sincronizar.
- **Servidor nuevo**: funciones en el proyecto de Vercel que ya publica la web y una base de datos gestionada. Es la primera parte del sistema que no funciona solo en local.
- **Publicación**: hoy la web publicada no se actualiza desde Git. Habrá que volver a publicarla y mantenerla al día.
- **Privacidad**: en la nube solo se guardan los nombres y colores de los equipos y la cronología, nunca jugadoras. Cualquiera con el código puede ver el partido.
- **Aplicación de escritorio**: sigue funcionando sin conexión. Solo importar por código necesita internet.
- **Motor** (`renderer/`): sin cambios.
