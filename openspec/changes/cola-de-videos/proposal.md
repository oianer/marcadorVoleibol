# Proposal

## Why

Un set de 25 minutos grabado en 4K tarda de 3 a 4 horas en convertirse en el vídeo con marcador. Lo habitual es grabar set a set y, al final, generar todos seguidos para olvidarse del equipo un par de horas. Hoy la aplicación de escritorio solo genera un vídeo cada vez y «Generar vídeo» no se puede pulsar mientras tanto: hay que volver al terminar cada uno para lanzar el siguiente, y el equipo se queda parado entre medias.

## What Changes

- **Cola de vídeos**: mientras se genera uno, desde otro proyecto (otro set) se puede pedir otro vídeo. Queda en cola y empieza solo cuando acaba el anterior. Se generan de uno en uno, por orden de llegada salvo que se cambie.
- **Aviso al encolar**: con un vídeo en marcha, el botón dice «Poner en cola» y, al pulsarlo, se avisa de que se ha puesto en cola y en qué puesto va.
- **Panel «Trabajos pendientes»**: se abre desde la barra de estado, desde «Vídeo» y desde la portada. Muestra el que está en marcha, con su fase, porcentaje y tiempo restante; los que esperan, en orden; y los terminados, fallidos o cancelados. Permite cancelar el que está en marcha, cambiar el orden de los que esperan con «Subir» y «Bajar», quitarlos de la cola, abrir la carpeta de los terminados y quitarlos de la lista.
- **Copia del proyecto al encolar**: cada trabajo guarda una copia del proyecto tal como estaba al encolarlo, con su calidad o su peso máximo, su modo «Rápido» o «Lento» y la resolución aceptada. Lo que se cambie después en el proyecto, o en sus ajustes de vídeo, no le afecta. El vídeo original no se copia: si se mueve o cambia antes de su turno, ese trabajo falla con un mensaje claro y la cola sigue.
- **Peso máximo y modos**: todas las comprobaciones y avisos de `limite-de-tamano-del-video` (peso demasiado pequeño, «se verá bastante peor», propuesta de resolución, aviso de que «Lento» tarda el doble) se hacen **al encolar**, con la persona delante, no al llegar su turno.
- **Espacio en disco de varios vídeos**: al encolar, el aviso de espacio suma lo que ocuparán los vídeos que ya esperan en el mismo disco. Antes de empezar cada uno se vuelve a comprobar; si no cabe, ese trabajo no empieza, se dice con las cifras y la cola sigue con el siguiente.
- **Cerrar con trabajos en cola**: al cerrar se pide confirmación diciendo cuántos vídeos quedan. Lo que esperaba no se pierde: al volver a abrir, la cola aparece en pausa con «Reanudar». El que estaba en marcha se cancela sin dejar archivos y vuelve a esperar el primero.
- **El equipo no se duerme** mientras haya un vídeo generándose; sí la pantalla.
- **BREAKING (interno)**: el puente entre la ventana y Python cambia de «un vídeo» a «una cola»: `start_video`, `video_status` y `cancel_video` se sustituyen por métodos de cola. La web y Python se publican juntas en el `.exe`, así que no afecta a nadie.
- Fuera de esta propuesta: generar dos vídeos a la vez, mover el que ya ha empezado, apagar el equipo al terminar y una cola en la web (que no genera vídeos).

## Capabilities

### New Capabilities

- `video-queue`: la cola de generación de vídeos de la aplicación de escritorio: encolar, orden y cambio de orden, ejecución de uno en uno, copia del proyecto, panel «Trabajos pendientes», cancelar y quitar, espacio en disco de varios vídeos, cierre y reanudación, y que el equipo no se duerma.

### Modified Capabilities

- `windows-desktop-app`: «Generar desde el proyecto» deja de impedir otro vídeo mientras se genera uno («Uno cada vez» pasa a «Poner en cola»); «Cancelar» distingue cancelar un trabajo de cerrar con la cola pendiente.
- `video-composition`: «Espacio en disco» tiene en cuenta los vídeos que ya esperan en la cola y se comprueba de nuevo antes de empezar cada uno.

## Impact

- `renderer/src/volleyscore_renderer/`: `video_job.py` (de un trabajo a una cola, con su hilo y su estado por trabajo), un módulo nuevo para guardar la cola en la carpeta de datos, `render_job.py` (espacio de varios trabajos y comprobación antes de empezar), `bridge.py` (métodos de la cola), `desktop.py` (cierre), y algo para impedir que Windows se suspenda.
- `web/src/`: `services/desktop.ts` (tipos y métodos de la cola), `app/video-view.ts` («Poner en cola» y el aviso), `components/status-bar.ts` (resumen de la cola y acceso al panel), un componente nuevo para el panel, la portada y `main.ts` (confirmación al cerrar).
- Sin cambios en el dominio, la nube ni el formato del proyecto.
- `docs/documento-funcional.md`, `docs/guia-de-uso.md` (generar varios sets seguidos) y `docs/problemas-frecuentes.md` (cola, espacio y cierre), con las capturas afectadas.
- Depende de `limite-de-tamano-del-video`: su pantalla (#201) toca `video-view.ts` y modifica los mismos requisitos, así que va antes.
