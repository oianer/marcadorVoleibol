# Design

## Context

La interfaz de `web/` es la misma en el navegador y en el `.exe`; las distingue `AppContext` (`live` es `null` en el `.exe`). `home-view.ts` pinta hoy todo seguido: directo (`live-home.ts`, solo en el navegador), nuevo proyecto, importar y lista. La cabecera está en `app.ts` y se oculta al anotar y al seguir. El `.exe` carga la interfaz desde `127.0.0.1` bajo una ruta que cambia en cada arranque, así que las direcciones de los recursos son relativas. Ver proposal.md.

## Goals / Non-Goals

**Goals:** reorganizar las pantallas reutilizando los formularios y la lista actuales; una sola interfaz para web y `.exe`.

**Non-Goals:** rediseñar los formularios, las secciones de un proyecto o las pantallas de anotar y seguir; cambiar identificadores internos; publicar una versión nueva.

## Decisions

1. **Rutas.** `#/` es la portada y `#/disputado` la pantalla de partidos disputados. En el `.exe` las dos pintan la de disputados, así que «Marcador» sigue apuntando a `#/` en ambos. Alternativa descartada: mostrar y ocultar sin ruta, porque «atrás» saldría de la aplicación.

2. **Desplegables.** Botones con `aria-expanded` que muestran u ocultan paneles creados una sola vez, de modo que lo escrito o una importación en curso no se pierden al cambiar de opción. Uno abierto como máximo; no se recuerda en la dirección. Se descarta `<details>`, que no se ve como los botones pedidos.

3. **Reparto del código.** `home-view.ts` queda como portada de la web; la pantalla de disputados pasa a un módulo propio. La lista de partidos de `live-home.ts` pasa a `live-match-list.ts`, que usa `live-start-view.ts`.

4. **Nombre.** `APP_NAME = 'Marcador'` y los textos de `renderer/` que lee la persona usuaria (título, diálogos, errores, `LEEME.txt`). Se mantienen `VolleyScore.exe`, el ZIP, `%LOCALAPPDATA%\VolleyScore`, el mutex, los paquetes de código y los nombres de las bases de datos del navegador: renombrarlos obligaría a migrar datos sin que se note nada.

5. **Imágenes.** Se parte de `assets/IconoRotamos.png` (295×326, fondo transparente), centrado en un lienzo cuadrado. Se generan una vez y se guardan en el repositorio: favicon e icono de acceso directo en PNG en `web/public/` (el servidor local del `.exe` conoce `.png`, no `.ico`) y un `.ico` de varios tamaños en `renderer/bundle/` para `--icon` de PyInstaller; la ventana toma el icono del ejecutable. Sin dependencias nuevas en la compilación.

6. **Contraste.** La flecha azul marino casi no se distingue sobre el fondo oscuro, así que en la cabecera el logotipo va sobre un círculo claro. El favicon y el icono quedan transparentes.

7. **Enlaces «Inicio».** Se quita el de la cabecera y el de la pantalla de anotar un partido nuevo, que ya tiene cabecera. Se conservan los de anotar y seguir, que no la tienen.

8. **Bloques y pantallas anchas.** Cada botón comparte un color con su panel, que va pegado a él. En el móvil forman un acordeón; a partir de 48 rem los botones van en fila y el panel abierto ocupa todo el ancho, como pestañas. Es solo CSS sobre el mismo documento, así que el `.exe` se ve como el navegador de escritorio.

9. **Proyecto nuevo.** No hay formulario previo: se crea con «Partido sin nombre», porque el formato exige un nombre, y `ProjectStore` lo mantiene abierto sin guardarlo hasta el primer cambio. Así «Volver» no deja proyectos vacíos. Se descarta guardarlo al crear.

## Risks / Trade-offs

- [Abrir un proyecto guardado en la web pide un clic más] → Es lo pedido; la dirección `#/disputado` se puede guardar en favoritos.
- [Mensajes que remiten a «Inicio», como el de la sección Vídeo en la web] → Revisarlos al quitar el botón.
- [Windows guarda en caché el icono anterior] → Comprobar con una copia del `.exe` en otra carpeta.

## Migration Plan

Vercel publica la web al fusionar, así que cada grupo de tareas debe dejarla utilizable. No hay datos que migrar; para volver atrás basta con revertir el PR.
