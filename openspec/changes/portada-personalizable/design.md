# Design

## Context

- `Presentation` (`project.ts`) solo guarda `enabled` y `durationMs` de cada pantalla. `drawCover` (`presentation-svg.ts`) apila filas centradas sobre `INTRO_SIZE` (1920x1080) con los colores y la tipografía del diseño activo; la misma función da la vista previa y el SVG del paquete.
- El renderer (`intro.py`) rasteriza cada pantalla al tamaño del vídeo y la pone **antes** de la grabación con `concat`, partiendo del primer fotograma (`[first]trim=end_frame=1,loop…`), que hoy queda tapado por completo por el fondo de la pantalla. El marcador es otra entrada (`overlay.py`) superpuesta con `overlay`.
- El paquete se escribe con la versión más baja que lo representa (`packageVersion`, D6 de `partido-amistoso`); el renderer rechaza versiones que no conoce.
- El diseñador del marcador ya resuelve arrastrar con ratón, dedo y flechas sobre una vista previa (`design-preview.ts`); conviene reutilizar su manejo de punteros y guías.

## Goals / Non-Goals

**Goals:**
- Un único modelo de portada, basado en elementos, que dibuje igual la vista previa, el editor y el vídeo.
- Que la portada «Clásica» generada desde el nuevo modelo sea idéntica, píxel a píxel salvo suavizado, a la de hoy.
- Reutilizar la capa superpuesta a pantalla completa para los patrocinadores (cambio siguiente).

**Non-Goals:**
- Editar la alineación (sigue con su diseño fijo).
- Animaciones de los elementos más allá del fundido de entrada y salida.
- Formas libres, sombras configurables o efectos de texto.
- Varias portadas por proyecto o guardar portadas como plantillas propias (posible ampliación).

## Decisions

### P1. Modelo: plantilla + elementos con posición relativa

```ts
interface CoverDesign {
  template: 'classic' | 'versus' | 'lower-third';
  placement: { kind: 'before' } | { kind: 'over'; startMs: Milliseconds };
  background: CoverBackground;      // color | gradient | image | first-frame, más velo {color, opacity}
  elements: readonly CoverElement[]; // en orden de capas: el último, delante
}
type CoverElement = {
  id: string;
  kind: 'competition' | 'name' | 'logo-A' | 'logo-B' | 'team-A' | 'team-B' | 'versus'
      | 'datetime' | 'venue' | 'note' | 'text' | 'image';
  visible: boolean;
  box: { x: number; y: number; width: number; height: number }; // % de 1920x1080
  style?: { size?: number; color?: Color; opacity?: number; align?: 'start'|'middle'|'end'; fontFamily?: FontFamily };
  text?: string;          // solo `text`
  image?: string;         // solo `image`: id del recurso
};
```

`Presentation.cover` gana `design?: CoverDesign`. **Ausente = «Clásica» sin tocar**: así un proyecto antiguo no se migra y `packageVersion` puede decidir con `cover.design === undefined`. Al tocar algo en el editor se materializa la plantilla en elementos.

Las plantillas son funciones puras `template(match, teams, design, measure) → CoverElement[]`. «Clásica» calcula las cajas con el mismo algoritmo de apilado de hoy, de modo que `drawCover` pasa a ser «dibujar elementos» y la plantilla clásica es un caso. Prueba de oro: el SVG de la clásica sin tocar es igual al de antes del cambio.

Alternativa descartada: posiciones absolutas en píxeles. Con porcentajes la portada se adapta igual que el marcador y no depende de la resolución.

El texto de los elementos de datos se lee siempre del partido (no se copia), para que cambiar la fecha en «Partido» actualice la portada. Un elemento cuyo dato está vacío no se dibuja (requisito «Elementos de la portada»).

### P2. Imágenes añadidas y de fondo

Se convierten a PNG con el mismo cargador que los escudos (`logo-loader.ts`: validación por contenido, SVG saneado, 10 MB), pero con lado máximo 1920 en lugar de 1024. Se guardan en el proyecto como recursos `coverImages: Record<id, TeamLogo-like>` y en el paquete en `assets/cover/<id>.png`. Al quitar un elemento se borra su recurso si nadie más lo usa.

### P3. Fondo «primer fotograma» y transparencia

En el SVG de la portada, el fondo es una capa más: color, degradado (`linearGradient`, admitido por el rasterizador) o imagen, y encima el velo. Con «primer fotograma» o con la portada encima del vídeo y fondo transparente, el SVG **no** pinta fondo.

- **Antes de la grabación**: el renderer ya parte del primer fotograma; basta con que la pantalla no lo tape. `rasterize_screen` deja de rellenar con `intro.background` cuando la pantalla es transparente.
- **Vista previa**: con vídeo, se dibuja sobre el fotograma (el reproductor ya sabe sacarlo para el diseñador); sin vídeo, sobre el color de fondo del diseño con el aviso del requisito.

### P4. Portada encima del vídeo: capa a pantalla completa

`TimelineFile` gana una lista `layers` de capas superpuestas a pantalla completa:

```ts
interface LayerFile { frame: string; fromMs: Milliseconds; toMs: Milliseconds; fadeMs: Milliseconds }
```

Cada `frame` es un SVG de `INTRO_SIZE`, que el renderer rasteriza al tamaño del vídeo encajado y centrado («contain», como las pantallas, pero sin rellenar alrededor). En FFmpeg cada capa es una entrada `-loop 1` limitada con `trim`, con `fade=in/out:alpha=1` y `overlay=…:enable='between(t,from,to)'` aplicada **después** del marcador. Los tiempos van en la base 1/90000 de la composición, así que son exactos.

Mientras la portada está encima, el marcador se oculta: al generar `states` se parte el intervalo visible para dejar un hueco `[startMs, startMs + durationMs)` (un estado «vacío»). Así no hace falta lógica nueva en el renderer y la vista previa del diseñador lo refleja sola.

Con pantallas antes de la grabación (alineación), las capas se desplazan igual que el marcador, porque se aplican a la grabación antes del `concat`.

Alternativa descartada: meter la portada en el flujo del marcador. El marcador es una imagen pequeña colocada en su posición; mezclarlo con una imagen a pantalla completa obligaría a rasterizar todos sus estados a pantalla completa.

### P5. Versión del paquete

Se reserva la siguiente versión libre (5 si este cambio llega antes que los otros que la necesitan) y `packageVersion` pasa a calcular el máximo de lo que el proyecto usa: amistoso → 4, `cover.design` presente → 5. Las versiones se asignan en el orden en que se fusionen los cambios; `patrocinadores-en-el-video` y `jugar-todos-los-sets` añaden su propia condición a la misma función. Web y renderer en el mismo PR.

### P6. El editor

Pantalla «Presentación» › «Portada»: a la izquierda (arriba en vertical) la vista previa editable; a la derecha, plegados: «Plantilla», «Fondo», «Mostrar» (casillas por elemento), «Elemento seleccionado» (tamaño, alineación, color, opacidad, tipografía, capas, quitar) y «Añadir» (texto, imagen). Selección con clic o tabulador; arrastre y flechas con la lógica de `design-preview.ts`, extraída a un módulo común; redimensionar con un tirador en la esquina, que conserva proporción en imágenes y escudos. Guías de centro a 1 % de distancia. Textos de ayuda mínimos (ver la nota de estilo del proyecto): las opciones se explican solas, solo avisos.

## Risks / Trade-offs

- [La clásica deja de verse idéntica al pasar al nuevo dibujo] → prueba de oro con varios proyectos de `presentation-svg.test.ts` y comparación de rasterizado en el renderer antes de tocar nada más.
- [Proyectos con muchas imágenes grandes pesan más] → lado máximo 1920 y PNG; el paquete ya comprime.
- [Fundido con `fade` y `alpha=1` en vídeos de frecuencia variable] → la composición ya trabaja en 1/90000; pruebas en `test_end_to_end.py` con 25, 29,97 y variable.
- [Portada encima con el marcador visible justo antes] → el hueco en `states` es exacto en tiempo y está cubierto por pruebas de la línea de tiempo.
- [Una versión anterior no abre proyectos con portada personalizada] → solo si se toca la portada (P1, P5); el aviso de versión futura ya existe.
- [Editor complejo en pantallas pequeñas] → en el móvil la vista previa ocupa el ancho y los controles se pliegan; el arrastre fino se complementa con las flechas.

## Migration Plan

Sin migración de datos: `cover.design` ausente equivale a la clásica. Web y renderer suben juntos en el `.exe`; la web publicada exporta la versión nueva solo si se usa la portada personalizada.
