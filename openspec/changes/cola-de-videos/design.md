# Design

## Context

- `VideoJobs` (`video_job.py`) guarda un único `_prepared`, un único hilo y un único `_status`. `start` lanza `RuntimeError` si hay otro en marcha, y la web desactiva «Generar vídeo» mientras `video_status` dice `running`.
- `prepare` ya trabaja con una copia: recibe el ZIP del proyecto en base64, lo escribe en una carpeta temporal, lo lee con `check_inputs` y se queda con el `ProjectPackage` en memoria dentro de un `RenderJob` inmutable, con calidad, `SizeLimit` y `short_side`. Lo que falta para la cola es guardar esa copia fuera de la memoria, para que sobreviva al cierre.
- `render` (`render_job.py`) ya no deja nada si falla o se cancela: trabaja en una carpeta temporal y en un `.partial.mp4` que solo se renombra al final. Un corte de luz sí lo deja.
- `space_warning` estima el peso de un solo trabajo (o usa el peso máximo) y, en «Lento», suma el análisis de la carpeta temporal si está en el mismo disco.
- Al cerrar, la web pregunta (`createCloseGuard` en `main.ts`) si `videoStatus()` dice `running`, y `DesktopWindow.run` llama a `jobs.close()`, que cancela y espera.
- La barra de estado (`status-bar.ts`) y «Vídeo» (`video-view.ts`) consultan `videoStatus()` cada segundo mientras hay algo en marcha.
- Los datos de la aplicación viven en `%LOCALAPPDATA%\VolleyScore` (`app.data_folder()`), con `Storage` para proyectos y ajustes.

Motivación y alcance: ver `proposal.md`.

## Goals / Non-Goals

**Goals:**
- Que la persona pueda encolar varios sets en unos minutos y no volver hasta que acaben todos.
- Que todo lo que pide su decisión (avisos de peso, propuesta de resolución, espacio, mismo proyecto dos veces) se resuelva al encolar.
- Que ningún cierre, fallo o cancelación deje archivos a medias ni pierda los trabajos que esperaban.

**Non-Goals:**
- Generar en paralelo: FFmpeg ya usa todos los núcleos; dos a la vez tardarían lo mismo o más, con el doble de memoria y de disco temporal.
- Mover el trabajo en marcha (habría que cancelarlo y perder lo hecho), arrastrar para reordenar, prioridades o programar a una hora.
- Apagar o suspender el equipo al terminar.
- Retomar un vídeo a medias: el que se interrumpe empieza de cero.

## Decisions

### C1. Una cola en Python, un único hilo trabajador

`VideoJobs` pasa a ser una cola: una lista ordenada de trabajos con `id`, estado (`waiting`, `running`, `done`, `failed`, `cancelled`), el `RenderJob`, el proyecto y su nombre, y el resultado o el motivo. Un hilo trabajador (no demonio, como hoy) toma el primero que espera, lo genera con `render` y pasa al siguiente; cuando no queda ninguno, termina, y se vuelve a lanzar al encolar.

- `prepare` no cambia de contrato: devuelve `id`, `errors`, `warnings` y `limit`. Añade dos avisos: espacio de la cola (C5) y «ya hay un vídeo de este proyecto en cola».
- `enqueue(prepared_id)` sustituye a `start`: añade el trabajo al final y devuelve su puesto (1 si empieza en el momento). Si la cola estaba en pausa, la web pregunta antes (C6).
- `move(job_id, offset)` mueve un trabajo que espera un puesto arriba (−1) o abajo (+1) entre los que esperan; si ya no espera (acaba de empezar) o está en un extremo, no hace nada y lo dice (`False`). Lo hace bajo el mismo cerrojo con el que el hilo toma el siguiente, así que nunca hay carrera: lo que ha empezado, empezado está.
- `cancel(job_id)` solo actúa sobre el que está en marcha (un `Event` por trabajo); `remove(job_id)` quita uno que espera o uno ya acabado; `open_folder(job_id)` abre la carpeta de uno terminado.
- `queue()` devuelve una foto de la cola: `paused` y la lista de trabajos con lo que hoy da `video_status` (fase, fracción, tiempo restante, ruta, avisos, error) más `id`, `projectId`, `projectName`, `name`, `limit` (peso y modo) y `position`.
- Los terminados se quedan en la lista hasta que se quitan, con un máximo de 20 (se olvidan los más antiguos).

Alternativa descartada: una cola en la web que llame a `start_video` cuando acabe el anterior. Depende de que la página esté abierta y respondiendo, no sobrevive al cierre y duplica en TypeScript el estado que ya tiene Python.

### C2. La copia del proyecto vive en la carpeta de datos

Al encolar, el ZIP que llegó en `prepare` se guarda en `VolleyScore\cola\<id>.zip` (escritura segura, como `write_safely`). El `RenderJob` en memoria se sigue usando mientras la aplicación esté abierta; el archivo sirve para reconstruirlo tras un cierre. Se borra al quitar el trabajo de la lista. El vídeo original no se copia (pesa gigas): se guardan su ruta, tamaño y fecha de modificación.

`prepare` deja de usar una carpeta temporal para el ZIP: lo guarda ya como `<id>.zip` en `cola\` y, si no se encola, se borra al preparar otro o al cerrar.

### C3. Antes de cada trabajo: el vídeo y el espacio

Justo antes de lanzar `render`, el hilo comprueba:
1. Que el vídeo existe y conserva tamaño y fecha. Si no: falla con «No se encuentra el vídeo del partido» o «El vídeo ha cambiado desde que se puso en cola».
2. Que el espacio libre en la carpeta de destino cubre el peso estimado (y el análisis de «Lento» si va al mismo disco), con la misma cuenta que `space_warning`. Si no: falla con las dos cifras, sin empezar.
3. Que la carpeta de destino existe (ya lo hace `render`).

No se vuelve a leer el vídeo con FFprobe: tamaño y fecha bastan para saber que es el mismo y evitan segundos de espera.

### C4. Peso máximo y modos: todo se decide al encolar

El `RenderJob` ya congela `size_limit`, `mode` y `short_side`. La estimación (`estimate_limit`), la propuesta de resolución y la confirmación de «se verá bastante peor» se hacen en `prepare` y en la web, antes de `enqueue`, como hoy antes de `start`. En la cola no se recalcula nada: si el vídeo es el mismo (C3), la estimación sigue valiendo. El panel muestra el peso máximo y el modo de cada trabajo para que se vea qué se pidió.

### C5. Espacio de varios trabajos

Se agrupan por disco (la raíz de la carpeta de destino, como `_same_disk`) los trabajos que esperan y el que está en marcha. Para cada uno se usa su peso máximo o su estimación por calidad; del que está en marcha, solo lo que le falta (peso estimado × (1 − fracción)). Al encolar, el aviso compara la suma de los del mismo disco más el nuevo con el espacio libre:

> Puede faltar espacio en el disco: con los vídeos en cola, pueden ocupar 18 GB y quedan 15 GB libres.

El análisis de «Lento» (hasta unos 12 GB en la carpeta temporal) **no se suma** entre trabajos: se borra al acabar cada uno y solo hay uno a la vez. Se cuenta solo el mayor de los que esperan, una vez.

Es un aviso, no un bloqueo: la estimación por calidad es orientativa y la persona puede liberar espacio mientras tanto. El bloqueo real es el de C3, con el espacio de ese momento.

Alternativa descartada: arrastrar para reordenar. Con dos o tres sets en cola, dos botones bastan, funcionan con teclado y lector de pantalla y no hay que montar arrastre accesible.

### C6. Cerrar, guardar y reanudar

- La cola se guarda en `VolleyScore\cola\cola.json` (versión, `paused` y los trabajos con sus datos, sin el `ProjectPackage`) cada vez que cambia de estado, no con el progreso.
- Al cerrar con trabajos en marcha o esperando, la web pregunta: «Quedan 3 vídeos por generar. Si cierras, se pararán y podrás reanudarlos al volver a abrir.» con «Cerrar» y «Seguir». Si se cierra, `close()` cancela el que está en marcha, espera a que `render` limpie y lo deja `waiting` el primero; la cola se guarda con `paused: true`.
- Al abrir, se lee `cola.json`: los `waiting` se reconstruyen leyendo su `<id>.zip` con `read_package` y el vídeo con FFprobe (para el `VideoInfo` y las herramientas); si algo falla, ese trabajo queda como fallido con el motivo. Un trabajo que estaba `running` (corte de luz) vuelve a `waiting` el primero y se borra su `.partial.mp4`, cuya ruta se guarda en `cola.json` al crearlo. Las carpetas temporales `volleyscore-*` huérfanas las limpia Windows; no se tocan para no borrar las de otra instancia.
- La cola reabierta queda en pausa: no empieza sola, porque quien cerró puede haber querido liberar el equipo. «Reanudar» la pone en marcha.
- Si se encola con la cola en pausa, el nuevo va al final y la web pregunta «Hay vídeos en pausa. ¿Reanudar la cola?» con «Reanudar» y «Dejar en pausa».

Alternativa descartada: no guardar nada y cancelar todo al cerrar, como hoy. Un cierre por error, o una actualización de Windows, tiraría la tarde de trabajo.

Alternativa descartada: reanudar sola al abrir. Puede arrancar horas de trabajo pesado cuando la persona solo quería anotar.

### C7. Que el equipo no se suspenda

Mientras el hilo trabajador está generando, se llama a `SetThreadExecutionState(ES_CONTINUOUS | ES_SYSTEM_REQUIRED)` desde ese mismo hilo, y a `SetThreadExecutionState(ES_CONTINUOUS)` al quedarse sin trabajo o al cerrar. Sin `ES_DISPLAY_REQUIRED`: la pantalla se puede apagar. Va en un módulo pequeño con `ctypes`, como `single_instance.py`, que no hace nada fuera de Windows para que las pruebas funcionen en CI.

### C8. El puente y la web

- Puente: `enqueue_video(id)`, `video_queue()`, `cancel_video(job_id)`, `move_video(job_id, offset)`, `remove_video(job_id)`, `resume_videos()`, `open_video_folder(job_id)`. Desaparecen `start_video`, `video_status` y `open_result_folder` (cambio interno: web y Python van juntas en el `.exe`).
- `services/desktop.ts`: `VideoQueue` y `VideoJob` sustituyen a `VideoStatus`; `describeProgress` sigue sirviendo para el trabajo en marcha.
- «Vídeo» (`video-view.ts`): el botón dice «Poner en cola» si hay algo en marcha o en pausa; tras encolar, un aviso breve «Puesto en cola: va el 2.º» con «Ver la cola». El resultado de este proyecto sigue viéndose abajo, como hoy, tomado del último trabajo del proyecto.
- Barra de estado: «Vídeo · Generando el vídeo: 42 % · 2 en cola», como botón que abre el panel. En la portada, una línea «3 vídeos en cola» (o «en pausa») que abre el panel.
- Panel «Trabajos pendientes»: un diálogo lateral con tres apartados (En marcha, En cola, Terminados), con «Subir» y «Bajar» en cada uno de «En cola» (botones con icono y palabra, accesibles con teclado; el foco se queda en el trabajo movido), consulta `video_queue()` cada segundo mientras está abierto. Textos cortos y sin términos técnicos, con lenguaje inclusivo.

## Risks / Trade-offs

- [La cola guardada apunta a un vídeo en un disco externo que no está conectado al abrir] → Se reconstruye igualmente desde el ZIP; la comprobación del vídeo se hace al llegar su turno (C3), no al abrir, y falla solo ese trabajo.
- [`cola.json` dañado o de otra versión] → Se ignora con un aviso en el registro y se borran los ZIP huérfanos de `cola\`; nunca impide abrir la aplicación.
- [Muchos ZIP grandes en la carpeta de datos] → Un proyecto con presentación pesa como mucho `MAX_PACKAGE_BYTES`; se borran al quitar el trabajo, y los terminados se limitan a 20.
- [Cancelar justo cuando acaba un trabajo y empieza otro] → `cancel` recibe el `id` del trabajo; si ya no es el que está en marcha, no hace nada.
- [El portátil se suspende igualmente al cerrar la tapa] → `SetThreadExecutionState` solo evita la suspensión por inactividad; se explica en `problemas-frecuentes.md`.
- [Un trabajo encolado con un aviso de espacio que nadie lee porque se fue] → El bloqueo de C3 evita que empiece sin sitio y la cola sigue con los que sí caben.

## Migration Plan

Sin datos que migrar: la carpeta `cola\` se crea al encolar por primera vez. Volver a una versión anterior deja `cola\` sin usar; no molesta. Requiere que `limite-de-tamano-del-video` esté fusionado (#201) y archivado antes de archivar este cambio, porque los dos modifican «Generar desde el proyecto» y «Espacio en disco».
