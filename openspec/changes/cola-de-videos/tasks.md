# Tasks

Cada grupo es una incidencia y un PR, y depende del anterior. El grupo 2 depende además de la #201 (pantalla del peso máximo), porque las dos tocan `video-view.ts`. Todo PR que cambie algo visible actualiza `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`, con sus capturas.

## 1. [OPUS] Motor de la cola en el renderer

- [x] 1.1 `VideoJobs` como cola: lista ordenada de trabajos con `id`, estado, proyecto y su nombre, `RenderJob`, resultado o motivo; un hilo trabajador no demonio que los genera de uno en uno y sigue tras un fallo o una cancelación; máximo de 20 terminados (C1). `move` de los que esperan, sin tocar el que está en marcha (C1). Pruebas con un `render` falso: orden, fallo en medio, cancelar el que está en marcha, quitar uno que espera, subir y bajar, extremos y mover uno justo cuando empieza
- [x] 1.2 `prepare` guarda el ZIP en `cola\<id>.zip` de la carpeta de datos y lo borra si no se encola; `enqueue` devuelve el puesto; `remove` borra su ZIP (C2). Pruebas de que cambiar el proyecto después no afecta y de que no quedan ZIP sueltos
- [x] 1.3 Antes de cada trabajo: vídeo presente y con el mismo tamaño y fecha, carpeta de destino y espacio libre suficiente; si no, falla con su motivo sin empezar y sigue el siguiente (C3). Pruebas de vídeo movido, vídeo sustituido y disco lleno
- [x] 1.4 Aviso de espacio de la cola al preparar: suma por disco de los que esperan, lo que le falta al que está en marcha y el mayor análisis de «Lento», una sola vez (C5); aviso «ya hay un vídeo de este proyecto en cola». Pruebas con peso máximo y con calidad, en el mismo disco y en otro
- [x] 1.5 Módulo para impedir la suspensión con `SetThreadExecutionState` mientras se genera, que no hace nada fuera de Windows (C7). Pruebas de que se pide al empezar y se suelta al vaciarse la cola, al pausar y al cerrar
- [x] 1.6 Puente: `enqueue_video`, `video_queue`, `cancel_video(job_id)`, `move_video`, `remove_video`, `resume_videos`, `open_video_folder` (C8). Mientras la web no cambie (grupo 2), `start_video`, `video_status`, `cancel_video()` sin argumento y `open_result_folder` siguen funcionando sobre la cola, para no romper la aplicación entre PR
- [x] 1.7 `pytest`, `ruff` y lo que ejecute CI en `renderer/`; probar a mano, con el `.exe` de desarrollo, que generar un vídeo sigue funcionando igual que hoy

## 2. [SONNET] Poner en cola desde «Vídeo» y la barra de estado

- [x] 2.1 `services/desktop.ts`: tipos `VideoQueue` y `VideoJob` y los métodos de la cola; quitar `startVideo` y `videoStatus` y, en el puente, los métodos antiguos que mantuvo el grupo 1 (C8)
- [x] 2.2 `video-view.ts`: «Poner en cola» si hay un vídeo en marcha; mismas comprobaciones y confirmaciones que al generar, con el aviso de proyecto repetido y el de espacio de la cola; aviso breve «Puesto en cola: va el 2.º»; el resultado de este proyecto, del último trabajo suyo
- [x] 2.3 `status-bar.ts`: avance del que está en marcha y «N en cola»; un solo sondeo de la cola compartido con «Vídeo», no dos
- [x] 2.4 `main.ts`: la confirmación de cierre cuenta los vídeos en marcha y en cola (el texto definitivo llega en el grupo 4)
- [x] 2.5 Verificar en el `.exe` de desarrollo: encolar dos sets de proyectos distintos con vídeos cortos, uno con peso máximo en «Lento»; editar el primero después de encolarlo; ver que se generan en orden y sin los cambios
- [x] 2.6 Documentación: «Generar el vídeo» en `documento-funcional.md` (4.9 Vídeo) y en `guia-de-uso.md` (generar varios sets seguidos); captura de «Vídeo» con «Poner en cola»
- [x] 2.7 `npm test`, `npm run lint` y `npm run build` en `web/`

## 3. [SONNET] Panel «Trabajos pendientes»

- [x] 3.1 Componente del panel: apartados «En marcha» (fase, porcentaje y tiempo restante), «En cola» (en orden) y «Terminados» (terminado, fallido con motivo o cancelado); nombre del vídeo y del proyecto, y peso máximo con su modo si lo tiene (C8). Pruebas de lo que muestra en cada estado
- [x] 3.2 Acciones: «Cancelar» en el que está en marcha, con confirmación; «Subir», «Bajar» y «Quitar de la cola» en los que esperan, sin «Subir» en el primero ni «Bajar» en el último y con el foco en el trabajo movido; «Abrir carpeta» y «Quitar» en los terminados; «Quitar los terminados»
- [x] 3.3 Accesos: la barra de estado y «Vídeo» («Ver la cola») abren el panel; en la portada, una línea con los vídeos en cola que lo abre; nada si no hay trabajos
- [x] 3.4 Accesibilidad: foco al abrir y al cerrar, región viva solo para cambios de estado (no para el porcentaje), teclado; claro y oscuro, vertical y horizontal
- [x] 3.5 Verificar en el `.exe` de desarrollo con tres trabajos: cambiar el orden de los que esperan y ver que se generan así, cancelar el que está en marcha, quitar uno mientras espera y abrir la carpeta del que termina
- [x] 3.6 Documentación: el panel en `documento-funcional.md` y `guia-de-uso.md`; capturas nuevas del panel con trabajos en los tres apartados
- [x] 3.7 `npm test`, `npm run lint` y `npm run build` en `web/`

## 4. [OPUS] Cerrar y reanudar la cola

- [x] 4.1 Guardar `cola\cola.json` en cada cambio de estado, con escritura segura; ruta del `.partial.mp4` del que está en marcha (C6). El orden cambiado también se guarda. Pruebas de lectura tolerante: archivo dañado, de otra versión o con ZIP que falta
- [x] 4.2 `close()`: cancela el que está en marcha, espera la limpieza y lo devuelve a la cola el primero; guarda en pausa. Al abrir: reconstruir los que esperan desde su ZIP, el que estaba en marcha vuelve el primero y se borra su archivo a medias; borrar los ZIP huérfanos (C6). Pruebas con un cierre limpio y con un corte simulado
- [x] 4.3 Cola en pausa: no empieza sola; «Reanudar» en el panel; al encolar con la cola en pausa, el nuevo va al final y se pregunta «Reanudar» o «Dejar en pausa»; la portada dice «N vídeos en pausa»
- [x] 4.4 Confirmación de cierre con el texto de C6 y las opciones «Cerrar» y «Seguir»
- [ ] 4.5 Verificar en el `.exe` con grabaciones reales: tres sets en cola durante horas sin tocar el equipo, que no se suspende y se suelta al acabar (`powercfg /requests`), el espacio libre al final y los tiempos; cerrar a mitad y reanudar; apagar de golpe a mitad y reabrir
- [x] 4.6 Documentación: cierre y reanudación en `documento-funcional.md`; `problemas-frecuentes.md` («Se cerró con vídeos en cola», «Falta espacio para la cola», «El portátil se suspende al cerrar la tapa»); captura de la portada con vídeos en pausa
- [ ] 4.7 `pytest`, `ruff`, `npm test`, `npm run lint` y `npm run build`

## Workflow follow-up

- Archivar `limite-de-tamano-del-video` antes que este cambio: los dos modifican «Generar desde el proyecto» y «Espacio en disco».
- Regenerar el `.exe` tras fusionar el grupo 4, según la costumbre del proyecto.
