# Proposal

## Why

El marcador solo dice cuántos sets lleva ganados cada equipo. Quien ve el vídeo del 2.º set no sabe cómo quedó el 1.º.

## What Changes

- Opción nueva en cada diseño, **Resultado de los sets anteriores**, desactivada por defecto.
- El marcador muestra los puntos de cada set ya terminado, en orden, con el del ganador resaltado: en un recuadro con el color de su equipo, y el del perdedor atenuado.
- En el **apilado**, una columna por set entre los sets ganados y los puntos actuales. En el **horizontal**, una franja bajo el marcador.
- Los resultados salen de los indicados en **Sets** («Con sus resultados») y de los sets terminados en los eventos del proyecto. No hay que escribirlos dos veces.

```
Apilado                              Horizontal
┌──────────────────────────────┐     ┌────────────────────────────────┐
│ NORTE ●  1  [25]  22    14   │     │ NORTE ●  1  14   11  1    SUR  │
│ SUR      1   21  [25]   11   │     │         [25]-21   22-[25]      │
└──────────────────────────────┘     └────────────────────────────────┘
```

Fuera de alcance: mostrar los puntos de sets de los que solo se sabe quién los ganó, un resumen final del partido, etiquetas «S1», «S2» y crear el proyecto del set siguiente a partir del actual.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Definida en el cambio `volleyscore-v1`, aún sin archivar.

- `scoreboard-designer`: opción y dibujo del resultado de los sets anteriores.

## Impact

- **Web**: estado del partido, modelo y validación del diseño, dibujo SVG, diseñador y vistas que dibujan el marcador.
- **Renderer**: ninguno; recibe las imágenes ya dibujadas.
- **Formato**: un campo nuevo y opcional en el diseño. No cambia la versión de esquema ni hay que volver a exportar nada.
- **Documentación**: `docs/formato-proyecto.md` y la guía de uso.
