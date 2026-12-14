# Design

## Context

- `live-view.ts` pinta el resultado como texto (`A – B`, en orden fijo) en `.live-result`; `follow-view.ts`, en la pastilla `.follow-sets`. Las tarjetas toman el color del equipo y el texto de `readableTextColor`, que devuelve blanco o negro.
- El borde de quien saca y las pastillas «Saque» son blancos fijos en `live.css` y `follow.css`.
- Con la fase `set_won`, la barra ofrece «Cerrar set»; `closeSet` añade el `set_end` y `setBreakCountdown` abre solo la cuenta atrás.
- `choiceDialog` es el diálogo común y su botón de cancelar dice siempre «Cancelar».
- El PR #170 añade el tema claro en anotar y seguir, con una línea oscura por fuera del borde blanco.

## Goals / Non-Goals

**Goals:** saber de quién es cada dato con las posiciones intercambiadas y con equipos claros; no olvidar cerrar un set.

**Non-Goals:** el marcador del vídeo, el programa de Windows, un letrero de fin de set y los resultados por set de la lista y del resumen.

## Decisions

### D1. Un color de contraste por tarjeta

La vista pone en cada tarjeta dos propiedades CSS: `--on-team` (`readableTextColor(color)`) y `--on-team-inverse` (el otro). El borde usa `--on-team`; la pastilla activa, fondo `--on-team` y letra `--on-team-inverse`. Sobre un color oscuro el resultado es el de hoy.

«Blanco» se amplía a cualquier color claro, con el mismo criterio que ya decide el color del texto: un amarillo tiene el mismo problema. Alternativa descartada: tratar solo `#ffffff`, que dejaría fuera blancos como `#fefefe`.

### D2. Recuadros de sets

Un componente común a anotar y seguir recibe los equipos, los sets ganados y el orden, y pinta dos recuadros con el color y `readableTextColor`, sin el guion. Cada recuadro lleva un contorno con `--text-tertiary` para que el blanco no se pierda sobre claro ni un color oscuro sobre negro. Al anotar, el orden sale de `swapped`, como las zonas; el texto para lectores de pantalla va en el mismo orden.

### D3. «¿Cerrar set?»

Se usa `choiceDialog`, ampliado con el texto del botón de cancelar («No») y un título. La vista recuerda por qué evento preguntó (el último del partido) y pregunta una vez cuando la fase es `set_won`: tras un punto, al rehacerlo, tras cambiar las reglas o al abrir el partido. Con «Sí» llama a `closeSet`, y la cuenta atrás sale como hoy. Si al responder el partido ya no está en `set_won` o se ha perdido el control, no hace nada.

No se guarda la respuesta: al recargar se vuelve a preguntar, que es lo útil si el set sigue pendiente.

### D4. Puntos en el centro de la tarjeta

El área de punto ocupa la tarjeta entera y la fila del nombre y el saque va por encima, así que el centro del área es el de la tarjeta. En tarjetas muy bajas la cifra se reduce lo justo para no llegar a la fila de arriba. Alternativa descartada: un relleno inferior igual a esa fila, que encoge mucho la cifra en móviles pequeños.

## Risks / Trade-offs

- [En el móvil la hoja sube desde abajo, justo donde se estaba tocando] → un «Sí» por error se arregla con «Deshacer», que reabre el set; el foco empieza en «No».
- [Dos equipos de colores parecidos] → los recuadros siguen el orden de las tarjetas, así que la posición también lo dice.

## Migration Plan

Sin migración: no cambian los datos ni la nube.
