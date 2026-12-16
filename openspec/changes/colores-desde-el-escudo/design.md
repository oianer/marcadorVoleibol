# Design

## Context

- `logo-loader.ts` decodifica el archivo en un `canvas`, sanea el SVG y devuelve un PNG de 1024 px como máximo (`TeamLogo`). Los píxeles están disponibles en ese momento sin coste extra.
- `teams-view.ts` guarda cada cambio al momento; los colores son tres `input type=color` (`COLORS`). No hay deshacer general en «Equipos».
- `readable-color.ts` ya elige blanco o negro por luminancia WCAG; `hsv-color.ts` convierte entre hex y HSV.

## Goals / Non-Goals

**Goals:**
- Una función pura y determinista `logoPalette(pixels) → Color[]` y otra `suggestTeamColors(palette, otherPrimary) → { colors, adjusted }`, probadas con imágenes sintéticas.
- Rápido: menos de 50 ms en un escudo de 1024 px en un móvil medio.

**Non-Goals:**
- Reconocer los colores «oficiales» de un club o leer nombres de color.
- Sugerir colores para el diseño del marcador (solo los del equipo, que el diseño ya puede usar).

## Decisions

### C1. Muestreo y fondo

Se reduce la imagen a 64 px de lado largo y se descartan los píxeles con alfa < 50 %. Para detectar un fondo opaco (JPEG con fondo blanco), se mira el anillo de píxeles del borde: si más del 60 % tiene un mismo color (distancia OKLab < 0,05), ese color se descuenta del recuento salvo que sea el único que hay. Así un escudo azul en fondo blanco da azul, pero un escudo blanco y negro sigue teniendo blanco.

### C2. Paleta en OKLab con *k-means* determinista

Cuantización en OKLab (perceptualmente uniforme, a diferencia de RGB o HSV) con *k-means*, k = 8, inicialización *k-means++* con semilla fija para que el mismo escudo dé siempre lo mismo, 10 iteraciones. Se fusionan los grupos a menos de ΔE<sub>OK</sub> 0,06 y se ordenan por **peso = proporción × (0,5 + croma)**, para que un color saturado pequeño (el rojo de una franja) pueda adelantar a un gris grande. Se devuelven hasta seis.

Alternativa descartada: *median cut* en RGB. Más simple, pero separa mal tonos parecidos y junta colores que el ojo distingue.

### C3. Principal, secundario y texto

- **Principal**: el primero de la paleta.
- **Secundario**: el siguiente de la paleta con ΔE<sub>OK</sub> ≥ 0,15 respecto al principal; si no hay, blanco o negro (el contrario del texto).
- **Texto**: `readableTextColor(principal)`.

### C4. Distinguir a los dos equipos

Umbral ΔE<sub>OK</sub> < 0,12 entre principales = «se parecen». Al sugerir para un equipo con el otro ya configurado:
1. Se recorre la paleta buscando el primer color que diste ≥ 0,12 del principal del otro; pasa a principal y el sugerido original, si se distingue del nuevo, a secundario.
2. Si no hay, se mueve la luminosidad OKLab del sugerido en la dirección que más lo aleja (aclarar si el otro es oscuro, oscurecer si es claro) en pasos de 0,05 hasta superar el umbral, y `adjusted = true` para el aviso.

«Diferenciar» aplica lo mismo al visitante con su paleta (o, sin escudo, solo el paso 2). El aviso de colores parecidos se recalcula en cada cambio.

### C5. Interfaz

- Al cargar un escudo: se guardan escudo y colores en el mismo guardado; los colores aparecen sin aviso ni «Deshacer». «Tomar colores del escudo» se muestra solo si los colores guardados difieren de los últimos que dejó el escudo (retenidos en memoria; al abrir un proyecto, los que sugiere su escudo).
- La paleta va dentro del grupo «Colores», como fila de muestras con `role="radiogroup"` y el nombre del color en hex como etiqueta accesible; se aplica al color seleccionado del grupo (principal por defecto).
- La paleta no se guarda en el proyecto: se recalcula del PNG del escudo al abrir «Equipos» (64 px, coste despreciable).

## Risks / Trade-offs

- [Escudos con degradados o fotos dan paletas raras] → el peso por croma y la fusión de grupos lo suavizan; siempre se puede cambiar a mano.
- [El fondo opaco no está en el borde (escudo recortado justo)] → entonces no se descuenta; lo peor es un blanco como principal, corregible con un toque en la paleta.
- [Umbrales mal ajustados] → se fijan con un juego de prueba de 15 escudos reales de la liga (rojo/rojo, azul/azul marino, blanco y negro, verdes) incluidos en las pruebas como imágenes pequeñas.
