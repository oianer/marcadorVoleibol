# Design

## Context

Ver proposal.md. El renderer superpone imágenes de un único tamaño y posición sobre el vídeo (D1, D3 de `volleyscore-v1`) y copia el audio compatible (D12). No sabe componer pantallas completas ni alargar el vídeo. Se parte del esquema 2 de `marcador-tiempos-muertos-y-posicion`.

## Goals / Non-Goals

**Goals:**
- Que el renderer siga recibiendo las imágenes ya dibujadas por la web.
- No cambiar nada del resultado cuando no hay presentación.

**Non-Goals:**
- Generar o unir archivos de vídeo intermedios.

## Decisions

### F1. La web dibuja las pantallas

Un SVG de 1920×1080 por pantalla, con los mismos elementos que admite el renderer. En el paquete: `overlay/intro/0001.svg`… y en `timeline.json`, `intro: { background, screens: [{ frame, durationMs }] }`, vacío si no hay. El renderer encaja cada pantalla en el vídeo conservando proporciones y rellena con `background`.

Alternativa descartada: dibujar un SVG a la resolución del vídeo. La web no la conoce al exportar.

### F2. Concatenar dentro de la misma codificación

Filtro `concat`: pantallas rasterizadas, a la frecuencia del vídeo, seguidas de la grabación ya compuesta con el marcador; silencio y audio original en paralelo, una vez por pista. El MP4 ya se recodifica entero, así que la imagen no pierde calidad adicional.

El audio pasa a AAC a 256 kb/s: una copia directa no admite anteponer silencio.

Alternativa descartada: codificar la presentación aparte y unir sin recodificar. Exige parámetros de vídeo y audio idénticos al original y falla con facilidad.

Sin presentación se usa exactamente la orden actual.

### F3. Datos

`match` gana `time`, `venue` y `note`; cada equipo, `players: [{ number, name, libero }]`; el proyecto, `presentation: { cover: { enabled, durationMs }, lineup: { enabled, durationMs } }`. Duplicar un proyecto los copia, así que solo se escriben una vez por partido.

## Risks / Trade-offs

- **[`concat` puede romper la precisión o los vídeos de frecuencia variable]** → Primera tarea del renderer: probar fotograma a fotograma a 25, 29,97, 30, 50, 60 fps y VFR antes de tocar la web.
- **[El audio queda desfasado tras la unión]** → Pruebas de sincronización existentes, repetidas con presentación.
- **[14 nombres por columna quedan pequeños]** → Comprobar la legibilidad a 720p.

## Migration Plan

Se implementa después de la v1.0.0 y de archivar `marcador-tiempos-muertos-y-posicion`. Web y renderer suben a la versión de esquema 3 en el mismo PR; quien use el ejecutable anterior tendrá que actualizarlo.
