# Proposal

## Why

Con las marcas de tiempos muertos visibles, el marcador se ve descuadrado: el nombre y el indicador de saque quedan más altos que los puntos, y las marcas no están centradas con el escudo.

## What Changes

- Escudo, nombre, saque, sets ganados y puntos de cada equipo van a la misma altura, con y sin marcas, en los dos formatos.
- Las marcas de tiempos muertos van centradas bajo el escudo; si no se ve escudo, bajo el nombre.
- El marcador con marcas puede quedar unos píxeles más alto. Sin ellas no cambia.

Fuera de alcance: cambiar tamaños, colores o separación horizontal, y añadir ajustes al diseñador.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Definida en el cambio `volleyscore-v1`, aún sin archivar.

- `scoreboard-designer`: alineación de los elementos y posición de las marcas.

## Impact

- **Web**: el dibujo SVG del marcador y sus pruebas.
- **Renderer**: ninguno; recibe las imágenes ya dibujadas.
- **Proyectos existentes**: se ven corregidos sin hacer nada. Un vídeo ya generado no cambia.
