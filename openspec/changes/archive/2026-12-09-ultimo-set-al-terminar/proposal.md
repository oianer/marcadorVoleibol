# Proposal

## Why

Al terminar el partido con los sets anteriores a la vista, el resultado del último sigue en grande, como si aún se jugara, y los demás, en pequeño y con el ganador resaltado. El resultado final no se lee como un conjunto.

## What Changes

- Con el punto que decide el partido, si el diseño muestra el resultado de los sets anteriores, el del último **pasa a verse como los demás**: a continuación de ellos, con el mismo tamaño, el recuadro del ganador y el perdedor atenuado.
- La puntuación en grande **desaparece** en ese momento, para no repetir el resultado.
- Con la opción desactivada no cambia nada: la puntuación sigue en grande.

```
Apilado, antes                        Apilado, después
┌───────────────────────────────┐     ┌──────────────────────────────┐
│ NORTE ●  3  [25]  22 [25]  25 │     │ NORTE ●  3  [25]  22 [25][25]│
│ SUR      1   21  [25] 19   18 │     │ SUR      1   21  [25] 19  18 │
└───────────────────────────────┘     └──────────────────────────────┘
[        FIN DEL PARTIDO        ]     [       FIN DEL PARTIDO        ]

Horizontal, antes                     Horizontal, después
┌────────────────────────────────┐    ┌────────────────────────────────────┐
│ NORTE ●   3   25  18   1   SUR │    │ NORTE ●   3              1     SUR │
│   [25]-21  22-[25]  [25]-19    │    │ [25]-21  22-[25]  [25]-19  [25]-18 │
└────────────────────────────────┘    └────────────────────────────────────┘
[        FIN DEL PARTIDO         ]    [          FIN DEL PARTIDO           ]
```

Fuera de alcance: cambiar el marcador al terminar un set que no decide el partido y añadir opciones.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Definida en los cambios `marcador-sets-anteriores` y `fin-del-partido`, aún sin archivar.

- `scoreboard-designer`: resultado del último set al terminar el partido.

## Impact

- **Web**: dibujo del marcador (`web/src/domain/scoreboard-svg.ts`). La vista previa, el reproductor y la exportación lo reciben de ahí.
- **Renderer y formato**: ninguno; las imágenes ya llegan dibujadas y el diseño no gana campos.
- **Proyectos existentes**: los que muestran los sets anteriores y llegan al final del partido cambiarán al volver a generar el vídeo.
- **Documentación**: la guía de uso.
