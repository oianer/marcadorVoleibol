# Design

## Context

- `composition.py` define las tres calidades (`Quality`: preset, `-crf` y bits por píxel «de un vídeo corriente», que solo sirve para estimar el peso) y `mp4_args` monta la orden de FFmpeg en una sola pasada. `render_job.py` la lanza con `run_ffmpeg`, comprueba el resultado y lo publica sin sobrescribir nada.
- El marcador y la presentación se preparan **a la resolución del vídeo** (`prepare_overlay`, `prepare_intro`, `place_scoreboard`) y `check_result` comprueba que el MP4 mide lo mismo que el original. Hoy no hay forma de cambiar la resolución.
- La web (`video-view.ts`) llama a `prepare_video` para comprobar y recibir avisos, y a `start_video` para empezar. Lo elegido por proyecto (carpeta, nombre, calidad) vive en `settings.json` vía `video-settings.ts`.
- `VideoInfo` no trae la tasa de bits del audio: el cálculo actual supone 256 kbps, lo que vale cuando se recodifica pero no cuando se copia el audio del original.

Motivación y alcance: ver `proposal.md`.

## Goals / Non-Goals

**Goals:**
- Un único sitio (Python) donde se decide cuánto pesa, cuánto se va a notar y qué resolución proponer, para que la web y el vídeo final nunca discrepen.
- El modo «Rápido» no cambia el tiempo de generación; el «Lento» lo duplica a lo sumo.
- Sin peso máximo, la orden de FFmpeg es exactamente la de hoy.

**Non-Goals:**
- H.265 u otros formatos o contenedores de salida.
- Garantizar el peso al byte en «Rápido».
- Medir la calidad real del resultado (comparar imágenes): el aviso es una estimación a partir de los datos del vídeo.
- Cambiar los tiempos de referencia de las tres calidades.

## Decisions

### D1. Cuánto cabe: peso máximo menos margen y menos audio

La tasa de vídeo disponible es `(peso máximo × 0,95 × 8 / duración total) − tasa del audio`, con la duración de la presentación incluida. El 5 % cubre el contenedor MP4, las pequeñas desviaciones del codificador y la presentación, que se cuenta como grabación. Si el resultado no llega a una tasa mínima razonable (sale cero o negativa), se rechaza antes de empezar y se dice el peso mínimo posible.

El audio se lee del original (nuevo dato en `VideoInfo`): si se copia, pesa lo que pesa; si se recodifica, 256 kbps por pista, como ya se hace.

### D2. Modo «Rápido»: calidad constante con techo

Una sola pasada con una calidad constante alta (la de «Alta») y un techo de tasa (`-maxrate` igual a la tasa disponible, `-bufsize` el doble). La imagen sencilla pesa menos que el máximo; la difícil se aprieta contra el techo. No hay inflado: pedir más de lo que hace falta no hace crecer el archivo.

El preset es el de «Equilibrada», para que el tiempo sea parecido. No garantiza el peso exacto, pero el techo y el 5 % de margen lo dejan por debajo en la práctica; si aun así se pasa, no es un error: se avisa al terminar con el peso real.

Alternativa descartada: tasa media fija en una pasada. Se pasa o se queda corta de forma impredecible, y desperdicia peso en las escenas fáciles.

### D3. Modo «Lento»: dos pasadas con tasa media

Primera pasada: se ejecuta la misma composición (vídeo, marcador, presentación) y se descarta la imagen, guardando solo el análisis en un archivo en la carpeta temporal, que se borra con el resto. Segunda pasada: tasa media igual a la disponible, ayudada por el análisis para repartir mejor el peso entre escenas difíciles y fáciles. Acierta el peso casi al byte.

- Para no inflar cuando sobra peso, la tasa de la segunda pasada se limita a la de «Alta» (la misma cifra que usa la estimación de peso); si el máximo es mayor, el vídeo pesa menos y se dice.
- El audio no se procesa en la primera pasada.
- La segunda pasada lleva además un techo de 1,5 veces la tasa media (`-maxrate`, con `-bufsize` el doble de la media). Sin él, con una imagen muy difícil de comprimir (ruido fuerte), x264 llegó a duplicar el peso pedido; con él acierta también en ese caso.
- El análisis de x264 ocupa unos 4 bytes por bloque de 16x16 píxeles y fotograma: un set de 30 minutos en 4K a 50 imágenes por segundo necesita unos 12 GB libres en la carpeta temporal mientras dura. El aviso de espacio lo cuenta: en el disco de destino si es el mismo, o como aviso aparte si no.
- La cancelación mata la pasada en curso y borra todo; el resultado no se publica hasta que acaba la segunda.
- Progreso: dos fases con su nombre («Analizando el vídeo», «Generando el vídeo»). El tiempo restante de la primera suma una estimación de la segunda igual a lo que lleva la primera, y se corrige al empezar la segunda.

Alternativa descartada: una pasada «más lenta» con un preset mejor. Mejora poco el acierto del peso y no da el control que se pide.

### D4. Aviso de pérdida: bits por píxel y fotograma

`calidad = tasa de vídeo disponible / (ancho × alto × imágenes por segundo)`. Niveles orientativos para H.264 con movimiento, como el voleibol:

| Nivel | Bits por píxel y fotograma |
|---|---|
| Sin pérdida apreciable | 0,08 o más |
| Se nota algo | de 0,04 a menos de 0,08 |
| Se verá bastante peor | menos de 0,04 |

Los valores de partida (0,12 y 0,06) salían de las reglas habituales; se han calibrado con grabaciones reales (tarea 1.8): un fragmento de móvil en Full HD comprimido a 0,081 y uno de la cámara en 4K pasado a Full HD a 0,095 se ven bien, y con los valores de partida habrían salido como «se nota algo». Se dejan juntos en una tabla en `composition.py`: la especificación habla de niveles, no de cifras.

Ejemplos con un set de 30 minutos a 50 imágenes por segundo: 6 GB en Full HD, 0,26: sin pérdida apreciable. 2 GB en 4K, 0,02: bastante peor. 2 GB en Full HD, 0,085: sin pérdida apreciable. 1,5 GB en Full HD, 0,063: se nota algo.

La estimación no mira el contenido: una escena muy sencilla se verá mejor y una muy movida, peor. Por eso el mensaje nunca promete que sea igual al original.

### D5. Proponer una resolución menor

Si el nivel es «bastante peor», se recorre una escalera de lado corto (2160, 1440, 1080, 720; solo valores menores que el original) y se propone la **mayor** sin pérdida apreciable; si ninguna lo es, la mayor con la que solo se nota algo. Si ninguna lo consigue, no se propone nada: se avisa y se dice cuánto peso haría falta en la resolución original para llegar a «se nota algo». Con los umbrales calibrados, quedarse en la mayor que «se nota algo» proponía 2560x1440 (0,048) para 2 GB en 4K, cuando Full HD (0,085) se ve sin pérdida apreciable.

Se cambia solo el tamaño; la velocidad, el número de fotogramas y la duración no se tocan. La relación de aspecto se conserva y las medidas se redondean a números pares (lo exige el formato). Al ser una propuesta, se aplica solo si la persona la acepta (`short_side` en `prepare_video`).

### D6. Reducir la resolución antes de dibujar el marcador

El filtro de composición escala el vídeo al principio, y el marcador, la presentación y `place_scoreboard` se calculan para la resolución de salida pasando un `VideoInfo` con las medidas nuevas. Así el marcador mantiene su posición y proporción exactas (la unidad de diseño sigue siendo la altura corta entre 1080) y se dibuja nítido, no escalado después. `check_result` espera las medidas de salida.

### D7. Una sola implementación del cálculo

El aviso, el peso y la propuesta se calculan en Python. La web los pide con un método nuevo del puente (`estimate_limit`: vídeo, peso máximo y modo) cada vez que cambia el campo, con una pequeña espera para no pedirlo a cada tecla, y `prepare_video` lo repite con lo que se va a generar (fuente de verdad). Duplicarlo en TypeScript obligaría a mantener dos tablas de umbrales, como pasa ya con la colocación del marcador.

### D8. Qué se guarda y qué no

Por proyecto y en el equipo (`settings.json`): peso máximo en bytes, unidad mostrada y modo. No se guarda la aceptación de bajar la resolución: se decide cada vez, con los datos de ese vídeo. Con peso máximo, la calidad se conserva pero no se usa.

### D9. Palabras de la interfaz

Nada de términos técnicos: «Peso máximo», «Rápido» y «Lento», «se nota algo», «se verá bastante peor». Las explicaciones cortas, como las de las calidades. Todo texto nuevo respeta el lenguaje inclusivo del proyecto.

## Risks / Trade-offs

- [El peso se pasa en «Rápido» con vídeos muy cambiantes] → Techo de tasa más 5 % de margen; si se pasa, se avisa con el peso real. Quien necesite el máximo exacto usa «Lento».
- [Los umbrales de los niveles no encajan con lo que se ve de verdad] → Son una tabla única y aislada; se calibran con una grabación real (la de 4K a 50 imágenes por segundo) y con una de móvil antes de dar el cambio por bueno.
- [«Lento» tarda más del doble por la composición del marcador en ambas pasadas] → Se avisa del tiempo antes de empezar; la primera pasada no codifica el audio. La medición real de ambos modos va en las verificaciones.
- [El audio copiado no pesa 256 kbps] → Se lee del original; si no se puede saber, se supone 256 kbps y la estimación lo dice como aproximada.
- [La presentación pesa menos que la grabación] → El peso se calcula sobre la duración total, presentación incluida, como si fuera grabación; es una imagen fija y pesa menos, así que el resultado queda por debajo del máximo, no por encima.

## Migration Plan

Sin cambios de formato ni de datos: los ajustes nuevos son opcionales y, si faltan, el comportamiento es el de hoy. Revertir es quitar el cambio; los ajustes guardados que sobren se ignoran.

## Open Questions

- Ninguna. Los umbrales de D4 ya están calibrados con grabaciones reales.

## Medidas con grabaciones reales

Fragmentos de 3 minutos (tarea 1.8):

| Vídeo | Máximo | Modo | Peso | Tiempo |
|---|---|---|---|---|
| Cámara 4K 50 fps (HEVC), sin bajar | 230 MB | Rápido | 219,6 MB | 23 min |
| Cámara 4K 50 fps, a Full HD | 230 MB | Lento | 218,9 MB | 28 min |
| Móvil Full HD 30 fps (H.264) | 115 MB | Rápido | 109,7 MB | 2 min 14 s |
| Móvil Full HD 30 fps | 115 MB | Lento | 109,4 MB | 3 min 35 s |
| Móvil Full HD 30 fps | — (Equilibrada) | — | 149,6 MB | 2 min 32 s |

En 4K casi todo el tiempo se va en descomprimir el HEVC de la cámara: un set de 25 minutos tarda de 3 a 4 horas. «Lento» tarda unas 1,6 veces lo que «Rápido» y «Rápido» no tarda más que sin máximo.
