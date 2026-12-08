# Design

## Context

Ver proposal.md. `web/` (TypeScript) contiene las reglas, el dibujo del marcador y las pantallas; `renderer/` (Python) comprueba el vídeo y lo genera con FFmpeg. Se comunican por un ZIP. `ProjectRepository` ya aísla el almacenamiento en cuatro operaciones.

Prueba del 2026-12-08 en Windows 11, con un ejecutable de PyInstaller, `pywebview` 6.2.1 y Python 3.12:

| Comprobación | Resultado |
|---|---|
| La interfaz compilada de `web/` se abre en la ventana | Sí, sin cambios |
| MP4 local de 1080p, con `ñ` en el nombre: reproducir y saltar | Sí, pidiendo solo los fragmentos necesarios |
| Pasar 8 MB de JavaScript a Python | Sí |
| Tamaño de la carpeta, sin FFmpeg ni `resvg_py` | 28 MB |

Sin probar: Windows 10 y equipos sin WebView2.

## Goals / Non-Goals

**Goals:**
- Reutilizar la interfaz y el motor, ya probados.
- Una sola implementación de las reglas y del dibujo, la de TypeScript.
- Que la aplicación lea siempre los ZIP de la web publicada.

**Non-Goals:**
- Que la web publicada lea los proyectos de la aplicación.

## Decisions

### G1. La interfaz actual dentro de una ventana propia

`pywebview` muestra en WebView2 la compilación de `web/`, incluida en el ejecutable. Python pone lo que un navegador no puede: archivos, FFmpeg y ventanas de Windows.

| Alternativa | Por qué no |
|---|---|
| Rehacer las pantallas en Tkinter o Qt | Reescribir reglas, dibujo y pantallas que ya funcionan; Tkinter no reproduce vídeo |
| Electron | Más de 200 MB y rehacer en JavaScript el motor de Python |
| Abrir el navegador del equipo | No controla la ventana: ni cerrar ni cancelar con seguridad |

### G2. Servidor local para la interfaz y el vídeo

Servidor HTTP en `127.0.0.1` y puerto libre, porque `<video>` necesita peticiones por fragmentos (`Range`) para saltar. Toda ruta empieza por un código aleatorio de cada arranque y se comprueba `Host`, para que otra página abierta en el equipo no pueda leer el vídeo. Solo sirve la interfaz y el vídeo del proyecto abierto.

### G3. Puente entre JavaScript y Python

Un objeto `desktop` en `web/src/services/`, única parte que conoce `pywebview`: proyectos y preferencias, elegir vídeo y carpeta, guardar un ZIP, comprobar, generar, cancelar, consultar el progreso y abrir carpeta o registro. Las pruebas usan uno simulado. Python valida todo lo que recibe.

### G4. Proyectos en disco

`%LOCALAPPDATA%\VolleyScore\projects\<id>.json`, con los escudos en base64 y la versión de esquema. Se escribe en un temporal y se renombra, para no perder el proyecto si se corta a mitad. Al leer se aplican la validación y las migraciones de importación; uno ilegible se señala y no se borra. El `id` se valida antes de usarlo como nombre.

Alternativa descartada: el IndexedDB de WebView2. Depende del puerto y de una carpeta que se borra con facilidad.

Los atajos y, por proyecto, la ruta del vídeo y la carpeta de destino van aparte, en `settings.json`: son de ese equipo y no viajan en el ZIP. Duplicar un proyecto no copia el vídeo, porque cada set tiene el suyo.

Solo se permite una ventana: abrir otra trae al frente la primera, para que dos no pisen el mismo proyecto.

### G5. El ZIP sigue siendo el contrato, pero interno

Al generar, la interfaz crea el mismo paquete que exporta y lo pasa en memoria a Python, que lo guarda en su carpeta temporal y lo lee como hasta ahora. Se conservan el motor, `fixtures/` y sus pruebas. El trabajo usa esa copia: editar mientras se genera no lo altera.

### G6. Sección «Vídeo»

Sustituye a «Exportación»: vídeo, carpeta, calidad, avisos, progreso y resultado. Exportar la copia en ZIP queda en la lista de proyectos, con la ventana de guardar de Windows, e importar, en el inicio. El trabajo corre en un hilo de Python y la interfaz consulta su estado, así que cambiar de sección no lo afecta.

### G7. Reproductor

`<video>` sobre el servidor de G2. El tiempo de un evento es `currentTime` en milisegundos enteros, con el mismo origen que usa el motor (D4).

El marcador encima es un SVG superpuesto que usa `drawScoreboard` y `placeScoreboard` con el tamaño del vídeo, así que coincide con el resultado sin código de dibujo nuevo. Una función pura de `domain/` da el estado en un instante, admitiendo eventos sin tiempo. El fondo del diseñador es el fotograma actual.

### G8. Web congelada

Se desactivan en `vercel.json` los despliegues automáticos; queda publicada la versión actual, de esquema 2. `web/` sigue compilando sola, para desarrollar en un navegador, y sus pantallas sin puente funcionan como hoy. Un ZIP exportado por esa versión se guarda en `fixtures/` como prueba de que siempre se puede importar.

### G9. Nombres

Programa y carpeta de datos: «VolleyScore». Las carpetas `web/` y `renderer/` no se renombran.

## Risks / Trade-offs

- **[Falta WebView2 en algún Windows 10]** → Se detecta al arrancar y se indica la descarga oficial de Microsoft.
- **[Vídeos que WebView2 no reproduce: AVI, MTS o audio AC-3]** → Se explica; se puede anotar escribiendo los tiempos y generar. Los MP4 H.264 con AAC, los habituales, sí se reproducen.
- **[El reloj del reproductor y el de FFmpeg difieren en algún contenedor]** → Se comparan fotogramas de grabaciones reales; «Desplazar» corrige una diferencia constante.
- **[Un ZIP con tiempos muertos hecho en la aplicación no se abre en la web congelada]** → Aceptado: el camino es de la web a la aplicación.
- **[Desaparecer el MOV perjudica a quien edite con otro programa]** → Nadie lo usa; está en el historial de Git.

## Migration Plan

1. Grupo 1, que también congela la web, antes de las incidencias de tiempos muertos: así no llegan a la web publicada.
2. La ventana de Tkinter se elimina en el grupo 2, cuando la nueva ya genera vídeos; `main` siempre puede generarlos.
3. Los proyectos que haya en la web se exportan desde ella y se importan.
4. Archivar `volleyscore-v1`, después `marcador-tiempos-muertos-y-posicion` y por último este cambio.
