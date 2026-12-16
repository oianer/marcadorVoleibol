# Design

## Context

- El renderer compone la grabación con el marcador (una entrada de imágenes con sus instantes, `overlay.py`), las pantallas de antes (`intro.py`, con `concat`) y, tras `portada-personalizable`, capas a pantalla completa (`layers`, P4 de ese cambio) con fundido y `enable`.
- La regla de oro de `transparent-overlay-generation`: el número de imágenes temporales depende de los estados distintos, no de la duración del vídeo.
- La web guarda los proyectos en su almacén (`project-store.ts`); en el `.exe` la web corre en WebView2 con su propio almacenamiento persistente. No hay datos de la aplicación fuera de los proyectos, salvo ajustes.
- Los escudos se validan, sanean y convierten a PNG en `logo-loader.ts`.

## Goals / Non-Goals

**Goals:**
- Un modelo de piezas declarativo, del que se derivan a la vez la vista previa y la lista de apariciones para el renderer, con la misma función pura.
- Que añadir patrocinadores no cambie nada en proyectos que no los usen (ni el vídeo, ni la versión del paquete).

**Non-Goals:**
- Sincronizar la biblioteca entre dispositivos por la nube.
- Logos animados (GIF, vídeo) o audio de patrocinadores.
- Piezas en «Seguir», anotar o la imagen del resultado.

## Decisions

### S1. Biblioteca aparte de los proyectos, copia en el proyecto

Almacén nuevo `sponsor-store` (misma tecnología que `project-store`) con `Sponsor { id, name, slogan, logo: TeamLogo, updatedAt }`. El proyecto guarda `sponsors: Sponsor[]` **copiados**, con el `id` de origen y su `updatedAt`. Así el proyecto es autosuficiente (paquete, renderer, otro equipo) y un vídeo ya configurado no cambia por tocar la biblioteca. «Actualizar desde la biblioteca» aparece cuando el `updatedAt` de la biblioteca es más reciente.

Alternativa descartada: el proyecto solo referencia ids. Rompe la exportación a otro equipo y cambia vídeos sin avisar.

El archivo de biblioteca es un ZIP propio (`*.patrocinadores.zip`) con `sponsors.json` y `logos/<id>.png`, validado como los paquetes de proyecto (tamaños, tipos, SVG ya convertido a PNG).

### S2. Modelo de piezas

```ts
type SponsorPiece =
  | { kind: 'fixed'; sponsorIds; arrangement: 'row'|'column'; position: Placement; size; opacity; window: Window }
  | { kind: 'carousel'; sponsorIds; position: Placement; size; everyMs; window: Window }
  | { kind: 'ticker'; sponsorIds; edge: 'top'|'bottom'; height; speed: 'slow'|'medium'|'fast'; showSlogans; background: {color, opacity}; schedule: Always | Every }
  | { kind: 'bumper'; sponsorIds; position: Placement; durationMs; everyMs }
  | { kind: 'breaks'; sponsorIds; timeouts: boolean; betweenSets: boolean; timeoutMs }
  | { kind: 'closing'; sponsorIds; title; durationMs };
```

Cada pieza lleva además un `id`, para los avisos y la pantalla. `Placement` es la posición del marcador (`Anchor`, `offsetX`, `offsetY`, en porcentaje del vídeo) y los tamaños van en unidades de diseño, con el lado corto a 1080, para que se comporte igual en vertical. Como mucho, una pantalla final. `Window` = todo el vídeo o `{fromMs, toMs}` de la grabación. Máximo 8 piezas.

### S3. Una función pura: piezas → apariciones

`sponsorAppearances(project, durationMs)` devuelve, para cada pieza, una lista de `{ fromMs, toMs, frame }` en tiempo de la grabación, con `frame` = el estado visual (qué logo, qué rótulo). Usa la línea de tiempo de eventos para «Pausas» (tiempo muerto → `[t, t + timeoutMs)`; descanso → `[set_end, siguiente set_start)`; eventos sin tiempo, ignorados), resta el hueco de la portada encima del vídeo y recorta a la duración de la grabación. Los solapes y el choque con la caja del marcador se calculan aquí también, para los avisos.

La vista previa y el paquete usan la misma función; la vista previa dibuja el estado del instante elegido.

### S4. En el renderer: una entrada por pieza, con estados repetidos

Para no depender de la duración (regla de los temporales), cada pieza estática (fijo, carrusel, cortinilla, pausas) se convierte en **una sola entrada** `ffconcat` de PNG transparentes con duraciones, como el marcador: los mismos archivos se referencian muchas veces (un carrusel de 3 logos en dos horas usa 3 imágenes y una lista larga). Los huecos usan una imagen vacía del mismo tamaño que las demás, porque FFmpeg reinicia el grafo si cambia el tamaño. Los fundidos (carrusel, cortinilla y pausas, medio segundo) se hacen con 4 imágenes intermedias por estado y transición, también reutilizadas. La pieza se coloca con `overlay` en su posición, como el marcador.

La **barra de desplazamiento** es una tira PNG con los logos y lemas una vez, que se repite en bucle: una sola imagen con la tira repetida hasta cubrir el ancho del vídeo más una, que `overlay` mantiene (con `-loop 1` se leería en cada fotograma), y `overlay=x='-mod((t - t0) * v * W, w_tira)'` (`w_tira`, el ancho de una sola) sobre una franja de fondo, dibujada en la misma imagen: es uniforme y no se nota que se mueve. `w_tira` no se redondea a píxeles, para que el error no se acumule en cada vuelta; la posición sí, a píxeles pares, como exige `overlay` con yuv420. Se ve con `enable`, según su horario. Con una sola tira desde `W`, al dar la vuelta desaparecería de golpe. La velocidad `v` se define en anchos de vídeo por segundo (lenta 1/20, media 1/12, rápida 1/8), así tarda lo mismo en cualquier resolución. La vista previa anima con la misma fórmula.

La **pantalla final** se dibuja como las de la presentación y se añade con `concat` después de la grabación, partiendo del primer fotograma, como las de antes: lo cubre entero, y del último no se sabe cuál es hasta el final. El audio se copia como hasta ahora: el MP4 admite pista de audio más corta que la de vídeo, y los reproductores lo tratan como silencio. Si el audio ya se recodificaba (pantallas antes o formato no admitido en MP4), se rellena con silencio al final.

Orden de capas en la composición: grabación → barras de desplazamiento → demás piezas (en el orden de la lista) → marcador → portada encima.

Alternativa descartada: una capa a pantalla completa por aparición (P4 de la portada). Con cortinillas y pausas a lo largo de dos horas serían cientos de entradas en el grafo de FFmpeg.

### S5. Paquete y versión

`project.json` lleva `sponsors` (sin el PNG) y `sponsorPieces`; los logos van en `assets/sponsors/<id>.png`. `timeline.json` gana `sponsors: { pieces: [...] }` con, por pieza, su lista `ffconcat` de estados y su posición, o los datos de la barra, y `closing` con su pantalla. `packageVersion` añade la condición «tiene alguna pieza» con la siguiente versión libre (ver P5 de `portada-personalizable`).

### S6. Pantallas

- **Portada de la aplicación** › menú: «Patrocinadores» abre la biblioteca (lista con logo, nombre y lema; añadir, editar, quitar, exportar, importar).
- **Proyecto** › «Patrocinadores»: arriba la vista previa con la barra de tiempo; debajo, «Del proyecto» (elegir de la biblioteca y ordenar arrastrando o con «Subir»/«Bajar») y «Piezas» (añadir de un menú con las seis, cada una en un plegado con sus opciones y «Quitar»). Avisos de solape bajo la vista previa. Mover las piezas posicionables arrastrándolas en la vista previa, con el módulo común de arrastre de `portada-personalizable`.

## Risks / Trade-offs

- [Grafo de FFmpeg pesado con 8 piezas] → cada pieza es una entrada; 8 entradas más el marcador son asumibles. Prueba de tiempo de generación con todas las piezas en un vídeo de 30 minutos.
- [La barra de desplazamiento sube mucho el peso del vídeo con peso máximo] → el movimiento continuo cuesta bitrate; avisar en «Vídeo» de que la barra siempre visible puede empeorar la calidad con peso máximo, y medirlo.
- [Diferencia entre vista previa y vídeo en la barra] → misma fórmula; tolerancia de un fotograma en la especificación.
- [La biblioteca se pierde si se borran los datos del navegador] → exportar e importar; mencionarlo en `problemas-frecuentes.md`.
- [Pantalla final y vídeos que ya se suben por partes con peso máximo] → la pantalla final cuenta en la duración para calcular el bitrate.
