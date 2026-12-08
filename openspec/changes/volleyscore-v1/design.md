# Design

## Context

Motivación en proposal.md. Entorno comprobado el 2026-12-07: Windows 11, i7-1165G7 con Iris Xe, 41 GB libres; Node 24.22, OpenSpec 2.1.1, Python 3.11/3.12/3.14/3.15, FFmpeg 2025-09 (build completo), `gh` 2.98. Repositorio vacío.

Dos hechos condicionan el diseño:

1. La web no ve el vídeo. Los tiempos los lee una persona en Google Drive, cuyo reproductor muestra minutos y segundos, sin milisegundos.
2. El marcador se diseña en un navegador (SVG) y se genera en Python. Dos motores de dibujo distintos acabarían divergiendo.

## Goals / Non-Goals

**Goals:**
- Que lo que se ve en la vista previa sea lo que sale en el vídeo.
- Que cada cambio de marcador caiga en el fotograma correcto, sin deriva.
- Que las reglas de voleibol existan en un solo sitio (TypeScript).

**Non-Goals:**
- Codificación por hardware. Medido en este equipo, `h264_qsv` (0,64x) fue más lento que `libx264 veryfast` (2,25x).
- Conservar HDR: la salida es H.264 SDR de 8 bits.

## Decisions

### D1. La web compila la línea temporal; el renderer no conoce el voleibol

Al exportar, la web recorre los eventos y escribe en el ZIP el resultado ya calculado: qué imagen del marcador se ve a partir de cada milisegundo, con un SVG por estado distinto. El renderer solo rasteriza y compone.

| Alternativa | Por qué no |
|---|---|
| Redibujar con Pillow | Dos implementaciones del diseño y de las reglas que mantener iguales |
| Exportar PNG desde el navegador | Obliga a conocer la resolución del vídeo al exportar |
| Navegador sin interfaz en el renderer | Pesado y frágil de distribuir |

`project.json` sigue siendo la fuente de verdad; `overlay/` es derivado y lleva el SHA-256 de `project.json` y de `design/scoreboard.json` para detectar paquetes editados a mano. Un partido tiene unos 200 estados de pocos KB.

### D2. Rasterizar con `resvg_py` y fuentes incluidas

`resvg` lee el mismo SVG que el navegador y produce PNG con alfa real (comprobado). Ambas aplicaciones usan los mismos archivos de `fonts/` (licencia OFL) y no se cargan fuentes del sistema; por eso la tipografía se elige de una lista cerrada. El SVG se limita a rectángulos, textos, imágenes embebidas y transformaciones. El ancho de los textos se mide y ajusta en la web, y queda fijado en el SVG. Pillow solo se usa en pruebas.

Comprobado con `scripts/compare_svg.py` (Chrome frente a `resvg_py` 0.5.0):
- `resvg` deja dentadas las imágenes que reduce mucho: los escudos se incrustan ya reducidos (`withScoreboardLogos`).
- Los parámetros `width` y `height` de `resvg_py` pueden desviarse un píxel: el tamaño se fija en los atributos del `<svg>`.

### D3. Superponer PNG con `ffconcat`, a precisión de milisegundo

Una imagen por estado y una lista `ffconcat` con duraciones, en un único filtro `overlay`. Ni un filtro por punto ni una imagen por fotograma.

El uso habitual de `ffconcat` **no es preciso**: trata las imágenes a 25 fps y redondea a 40 ms. Prueba con 60 cambios en 20 s:

| Vídeo | ffconcat por defecto | Configuración elegida |
|---|---|---|
| 25 fps | 30 fotogramas erróneos | 0 |
| 29,97 fps | 25 | 0 |
| 60 fps | 36 | 0 |
| Variable (VFR) | 31, timestamps alterados | 0, timestamps idénticos |

Configuración elegida:
- `option framerate 1000` en cada imagen de la lista.
- `settb=1/90000` en el vídeo antes de `overlay`.
- `overlay=...:shortest=1:eof_action=repeat`, con la última imagen prolongada más allá del final, para no añadir fotogramas.
- `-fps_mode passthrough -enc_time_base:v 1:90000 -video_track_timescale 90000`, para conservar VFR sin desfase.

- `-safe 0`, porque las listas "seguras" no admiten opciones, y FFmpeg se ejecuta en la carpeta de las imágenes.

`overlay` en yuv420 solo coloca en posiciones pares: si la del marcador es impar, se le añade un píxel transparente. FFmpeg convierte los colores del marcador según la matriz del vídeo; si un vídeo HD no la indica, se le asigna bt709.

El MP4 se compone directamente desde los PNG; nunca pasa por el MOV.

### D4. Significado del tiempo

El tiempo es un entero en milisegundos desde el inicio del vídeo. El cambio se ve en el primer fotograma cuyo instante es igual o posterior. Cada estado tiene tiempo absoluto y las duraciones se calculan por diferencia de enteros, así que no hay error acumulado. Con varios eventos en el mismo instante se ve el último según el orden de la lista.

El cronómetro manual calcula su tiempo por diferencia de reloj (`performance.now()`), no contando ticks, porque el navegador ralentiza los temporizadores en segundo plano. Al recargar la página vuelve a estar sin iniciar.

### D5. Orden y tiempo de los eventos son cosas distintas

El **orden de la lista** determina el marcador; el **tiempo** determina cuándo se ve. Si no concuerdan se avisa, y "ordenar cronológicamente" es una acción explícita. Un evento puede quedar sin tiempo (`null`) y completarse después.

Con eventos sin tiempo, negativos o desordenados se puede exportar (sirve de copia de seguridad), pero el paquete se marca como no renderizable y el renderer lo rechaza.

### D6. Eventos

```
{ id, type, team?, videoTimeMs|null, recordedAt, payload }
type: set_start | point | serve_change | score_correction | set_end
```
- `set_start` contiene número de set, marcador inicial, saque, objetivo y diferencia.
- `score_correction` fija un marcador **absoluto**: los puntos anteriores que se editen después no lo alteran.
- `set_end` se añade con el punto o la corrección que cierra el set, en su mismo instante, y forma con él una sola acción para deshacer. Si una edición posterior hace que el set ya no esté ganado, el `set_end` no tiene efecto y se señala.

El estado es `reduce(config, events)`, función pura. Deshacer/rehacer guarda versiones inmutables de la lista en memoria durante la sesión; no es un evento.

### D7. Formato del paquete (schema_version 1)

```
project.json             proyecto, equipos, reglas, estado inicial, eventos, diseño activo
design/scoreboard.json   diseños guardados
assets/team_a_logo.png   (opcional)
assets/team_b_logo.png   (opcional)
overlay/timeline.json    derivado: tamaño, posición, estados [{fromMs, frame}], fin, huellas
overlay/frames/0001.svg  derivado: un SVG por estado distinto
metadata/version.json    schema_version, aplicación, versión, fecha
```
El requisito original pone el diseño tanto en `project.json` como en `design/scoreboard.json`; para no duplicarlo, vive en el segundo y el primero guarda el identificador del activo. Las migraciones son funciones `v1→v2` encadenadas en la web. El renderer admite solo las versiones que conoce y, si no, pide actualizarse o reexportar.

`fixtures/` contiene paquetes generados por las pruebas web que las de Python leen: es la prueba de contrato.

### D8. Posición y escala

El diseño se define sobre un lado corto de 1080 unidades. Escala = `min(ancho, alto) / 1080 × escala del usuario`, reducida si el marcador no cabe entre los márgenes. La posición es uno de nueve anclajes más márgenes en las mismas unidades. Así 720p, 1080p y 4K son proporcionales y el vídeo vertical funciona.

### D9. Seguridad de archivos

- **Escudos**: se cargan en un `<img>` (donde los SVG no ejecutan código), se redibujan en un canvas a un máximo de 1024 px y se guarda solo el PNG. El SVG original no se conserva.
- **ZIP**: se leen por nombre solo las entradas conocidas, sin extraer rutas arbitrarias, con límite de tamaño descomprimido.
- **SVG en el renderer**: se rechazan referencias que no sean `data:`.

### D10. Web sin frameworks

Vistas como funciones que generan DOM, un almacén observable y enrutado por `#hash` (sin reglas en Vercel). IndexedDB nativo. Dependencias de desarrollo: Vite, TypeScript, Vitest, `fake-indexeddb` y ESLint. `domain/` no puede importar nada de la interfaz; lo comprueba el linter.

### D11. Tkinter y distribución

| | Tkinter/ttk | PySide6 |
|---|---|---|
| Tamaño añadido | Mínimo, viene con Python | Más de 100 MB |
| Aspecto | Correcto | Mejor |
| Suficiente para una ventana con formulario y progreso | Sí | Sí |

Se elige Tkinter. El proceso corre en un hilo y se comunica por cola. Se fija Python 3.12 por la madurez de PyInstaller y de las ruedas binarias. Se distribuye en carpeta (`onedir`), con `ffmpeg.exe` y `ffprobe.exe` al lado y el aviso de licencia GPL; los binarios no van a Git. FFmpeg se busca junto al programa y luego en el PATH.

### D12. Salida

- **MP4**: `libx264`, `yuv420p`, `+faststart`. Perfiles: Rápida (`veryfast`, CRF 21), Equilibrada (`faster`, CRF 20, predeterminado), Alta (`medium`, CRF 18).
- **Audio**: copia si es AAC, MP3, AC-3, E-AC-3, ALAC, FLAC u Opus; si no (p. ej. PCM), AAC a 256 kb/s y se informa.
- **MOV**: ProRes 4444 (`yuva444p10le`), a tamaño completo y frecuencia constante.
- Se escribe en un `*.partial.*` nuevo y se renombra cuando todos los archivos pedidos superan las comprobaciones: estructura completa (detecta archivos truncados, que FFmpeg abre sin error), resolución, audio e instante del último fotograma. Si el archivo que se iba a reemplazar está abierto, se guarda como `nombre (2)`.

### D13. GitHub y modelos

Cada grupo de `tasks.md` es una incidencia, con `[OPUS]` o `[SONNET]` en el título. Opus: lógica con riesgo (reglas, contrato, dibujo SVG, FFmpeg, pruebas integrales). Sonnet: pantallas, configuración y documentación. Cada incidencia enlaza su grupo y cada PR la cierra.

## Risks / Trade-offs

- **[Drive muestra segundos, no milisegundos]** → El error de lectura, de hasta 1 s, domina sobre el técnico. Se admiten milisegundos y desplazar en bloque. Para afinar se puede abrir el archivo descargado en un reproductor con más precisión.
- **[Introducir unos 180 tiempos por partido es lento]** → Cronómetro manual, o un solo campo y una tecla por punto: `1830` y la tecla del equipo. Las teclas solo llegan a la ventana activa, así que Studio y el vídeo se usan en ventanas contiguas, con Studio activa.
- **[El MOV ocupa mucho]** → Medido: unos 65 MB/min a 1080p30, 7,7 GB en dos horas; bastante más en 4K. Se estima y se comprueba el espacio libre antes de empezar.
- **[Codificar tarda]** → Medido a 1080p30: 2,25x con `veryfast` y 0,9x con `medium`, con vídeo sintético. Una cámara real y 4K irán más lentos.
- **[El navegador puede borrar IndexedDB]** → Se solicita almacenamiento persistente y se recomienda exportar.
- **[Vídeo HDR o 10 bits]** → Los colores pueden cambiar; se detecta y se avisa.
- **[`resvg_py` es un proyecto pequeño]** → Versión fijada y aislada tras una función; el recambio es `resvg.exe`.
- **[Ejecutable sin firmar]** → Windows SmartScreen avisará; firmarlo cuesta dinero. Se documenta.
- **[Partido repartido en varios archivos de vídeo]** → Un proyecto por archivo: se duplica y se ajusta el estado inicial.

## Migration Plan

No hay datos previos. La web se despliega desde `main` y se revierte al despliegue anterior en Vercel. El ejecutable se publica como GitHub Release.
