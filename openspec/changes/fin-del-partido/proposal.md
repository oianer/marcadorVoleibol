# Proposal

## Why

Al terminar el partido, el marcador se queda como tras cualquier otro punto. Si el diseño oculta los sets ganados, el vídeo acaba sin decir quién ha ganado.

## What Changes

- Con el punto que decide el partido, el marcador muestra los **sets ganados** de cada equipo, aunque el diseño los oculte.
- A la vez aparece el letrero **«FIN DEL PARTIDO»**, con el estilo del de tiempo muerto y los colores del equipo ganador. Los dos permanecen hasta que el marcador desaparece.
- El resultado de los sets anteriores se sigue viendo si su opción está activada, y no aparece si no lo está.
- No hay opción para desactivarlo.

```
Apilado, con sets anteriores          Horizontal, sin sets anteriores
┌───────────────────────────────┐     ┌────────────────────────────┐
│ NORTE ●  3  [25]  22 [25]  25 │     │ NORTE ●  3  25  18  1  SUR │
│ SUR      1   21  [25] 19   18 │     └────────────────────────────┘
└───────────────────────────────┘     [      FIN DEL PARTIDO       ]
[        FIN DEL PARTIDO        ]
```

Fuera de alcance: nombrar al ganador en el letrero, cambiar su texto o su duración y una pantalla de resumen.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Definida en el cambio `volleyscore-v1`, aún sin archivar.

- `scoreboard-designer`: sets ganados y letrero al terminar el partido.

## Impact

- **Web**: estado y dibujo del marcador (`web/src/domain/scoreboard-svg.ts`). La línea temporal, la vista previa, el reproductor y la exportación lo reciben de ahí.
- **Renderer y formato**: ninguno; las imágenes ya llegan dibujadas y el diseño no gana campos.
- **Proyectos existentes**: los que llegan al final del partido lo mostrarán al volver a generar el vídeo.
- **Documentación**: la guía de uso.
