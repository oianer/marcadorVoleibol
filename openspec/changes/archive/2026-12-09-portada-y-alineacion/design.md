# Design

## Context

Ver proposal.md. Desde `aplicacion-de-escritorio`, la interfaz de `web/` va dentro del ejecutable y dibuja el marcador; al generar, crea el paquete ZIP en memoria y el motor de `renderer/` lo lee (G5). El motor superpone imágenes de un único tamaño y posición sobre el vídeo (D1, D3 de `volleyscore-v1`) y copia el audio compatible (D12). No sabe componer pantallas completas ni alargar el vídeo. Se parte del esquema 2.

## Goals / Non-Goals

**Goals:**
- Que el motor siga recibiendo las imágenes ya dibujadas por la interfaz, como el marcador.
- No cambiar nada del resultado cuando no hay presentación.

**Non-Goals:**
- Generar o unir archivos de vídeo intermedios.
- Mostrar la presentación en el reproductor: sirve para anotar la grabación.
- Que la web publicada abra proyectos de esquema 3.

## Decisions

### F1. La interfaz dibuja las pantallas

Un SVG de 1920×1080 por pantalla, con los mismos elementos que admite el motor. En el paquete: `overlay/intro/0001.svg`… y en `timeline.json`, `intro: { background, screens: [{ frame, durationMs }] }`, vacío si no hay. El motor encaja cada pantalla en el vídeo conservando proporciones y rellena con `background`.

La vista previa usa el mismo dibujo, en «Partido», así que coincide con el resultado.

Alternativa descartada: dibujar un SVG a la resolución del vídeo. La interfaz puede conocerla ahora, pero el paquete también se exporta sin vídeo, y un tamaño fijo mantiene el formato independiente del archivo.

### F2. Concatenar dentro de la misma codificación

Filtro `concat`: pantallas rasterizadas, a la frecuencia del vídeo, seguidas de la grabación ya compuesta con el marcador; silencio y audio original en paralelo, una vez por pista. El MP4 ya se recodifica entero, así que la imagen no pierde calidad adicional.

El audio pasa a AAC a 256 kb/s: una copia directa no admite anteponer silencio.

Alternativa descartada: codificar la presentación aparte y unir sin recodificar. Exige parámetros de vídeo y audio idénticos al original y falla con facilidad.

Sin presentación se usa exactamente la orden actual.

### F3. Datos

`match` gana `time`, `venue` y `note`; cada equipo, `players: [{ number, name, libero }]`; el proyecto, `presentation: { cover: { enabled, durationMs }, lineup: { enabled, durationMs } }`. Se guardan en el proyecto del disco (G4 de `aplicacion-de-escritorio`) y viajan en su ZIP. Duplicar un proyecto los copia, así que solo se escriben una vez por partido.

### F4. Dónde se editan

En «Partido», junto a nombre, competición, categoría y fecha: hora, lugar, texto libre, activar cada pantalla, su duración y la vista previa. En «Equipos», las jugadoras de cada equipo. No se añade ninguna sección.

## Risks / Trade-offs

- **[`concat` puede romper la precisión o los vídeos de frecuencia variable]** → Primera tarea del motor: probar fotograma a fotograma a 25, 29,97, 30, 50, 60 fps y VFR antes de tocar la interfaz.
- **[El audio queda desfasado tras la unión]** → Pruebas de sincronización existentes, repetidas con presentación.
- **[14 nombres por columna quedan pequeños]** → Comprobar la legibilidad a 720p.
- **[Un ZIP de esquema 3 no se abre en la web congelada]** → Aceptado, como con los tiempos muertos: el camino es de la web a la aplicación.

## Migration Plan

Se implementa después de la v1.0.0 y de archivar `volleyscore-v1`, `marcador-tiempos-muertos-y-posicion` y `aplicacion-de-escritorio`. Interfaz y motor suben a la versión de esquema 3 en el mismo PR, porque van en el mismo ejecutable. Los proyectos guardados se migran al abrirlos.
