# Proposal

## Why

Una cámara de acción en 4K a 50 imágenes por segundo deja unos 8 GB por set. El vídeo con marcador sale parecido de grande, y a veces más, porque se vuelve a comprimir. Hoy solo se puede elegir entre tres calidades (Rápida, Equilibrada y Alta), y ninguna dice cuánto va a ocupar: el peso sale de lo que tenga la imagen. Quien quiere un vídeo pequeño, para subirlo, mandarlo o guardarlo, no puede pedirlo ni sabe si se verá bien.

## What Changes

- **Peso máximo opcional** en la pantalla «Vídeo»: la persona escribe cuánto quiere que pese como máximo (por ejemplo, 2 GB) y la aplicación calcula cómo comprimir para que quepa. Sin peso máximo, todo sigue como hoy, con Rápida, Equilibrada y Alta.
- **Aviso de lo que se pierde**: antes de generar, la aplicación estima cuánto se va a notar y lo dice con tres niveles: «sin pérdida apreciable», «se nota algo» y «se verá bastante peor». Se calcula con los datos del vídeo (resolución, imágenes por segundo y duración), sin esperar a generarlo.
- **Propuesta de bajar el tamaño de la imagen**: si se va a ver bastante peor, la aplicación propone una resolución menor (por ejemplo, de 4K a Full HD) con la que se vería bien, y dice el peso que tendría. Aceptarla es decisión de la persona; si no, se genera como estaba.
- **Dos formas de ajustar el peso**, a elegir:
  - **Rápido**: tarda lo mismo que hoy. El peso queda por debajo del máximo, o muy cerca, con un pequeño margen; si la imagen es sencilla, puede salir bastante menor.
  - **Lento**: tarda más o menos el doble, porque primero analiza el vídeo entero y después lo genera. A cambio, el peso se acerca mucho al máximo y se aprovecha mejor.
- **Aviso de tiempo**: al elegir «Lento», se avisa de que tardará más o menos el doble.
- Los avisos de espacio en disco usan el peso máximo elegido, en lugar de la estimación por calidad.
- Fuera de esta propuesta: H.265 u otros formatos de salida. El vídeo sigue siendo un MP4 en H.264.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `video-composition`: nuevo requisito de peso máximo (modos, estimación de pérdida y propuesta de resolución); «Conservar el vídeo» admite una resolución menor solo si la persona la acepta; «Espacio en disco» usa el peso máximo cuando lo hay.
- `windows-desktop-app`: la pantalla «Vídeo» ofrece el peso máximo y el modo, y recuerda lo elegido para cada proyecto, como la calidad.

## Impact

- `renderer/src/volleyscore_renderer/`: `composition.py` (parámetros de compresión por peso máximo, escalado y estimación de pérdida), `render_job.py` (generar en una o dos fases, con su progreso y la limpieza de archivos temporales), `video_job.py` y `bridge.py` (nuevos datos al preparar el trabajo y respuesta con el aviso de pérdida y la propuesta), `ffmpeg_tools.py` si hace falta pasar la ruta del análisis.
- `web/src/`: `app/video-view.ts` (peso máximo, modo y avisos), `services/desktop.ts`, `storage/video-settings.ts` (guardar lo elegido por proyecto) y estilos.
- Sin cambios en el dominio, la nube ni el formato del proyecto; lo elegido se guarda en `settings.json`, no en el ZIP.
- `docs/documento-funcional.md`, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md` (cuánto ocupa y cuánto tarda), y las capturas afectadas de `docs/capturas/`.
- Riesgo: que el 5 % de margen no baste en vídeos muy variables. Los umbrales de «se nota» y «se verá peor» son orientativos y se calibran con vídeos reales en el grupo de verificación.
