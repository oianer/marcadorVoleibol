# Design

## Context

- `VideoJobs.move(job_id, offset)` (`video_job.py`) intercambia un trabajo con el vecino entre los que esperan, bajo el cerrojo con el que el hilo toma el siguiente (C1 de `cola-de-videos`), y guarda la cola.
- `queue-panel.ts` vuelve a pintar el panel tras cada sondeo de la cola, conservando el foco por `data-key`; «Subir» y «Bajar» llaman a `desktop.moveVideo` y anuncian el nuevo puesto.

## Goals / Non-Goals

**Goals:**
- Un único movimiento atómico por arrastre, con la misma garantía frente a carreras que «Subir».
- Que el sondeo de la cola no interrumpa un arrastre en curso.

**Non-Goals:**
- Arrastrar con el teclado (para eso están «Subir» y «Bajar»).
- Seleccionar y arrastrar varios trabajos a la vez.

## Decisions

### A1. `move_to(job_id, place)` en el renderer

`place` es el puesto final entre los que esperan (0 = el primero). Bajo el cerrojo: si el trabajo ya no espera, `False`; si no, se saca de la lista de los que esperan, se inserta en `min(place, n - 1)` y se reescriben esas posiciones en `self._jobs` sin tocar el que está en marcha ni los terminados; se guarda la cola. `move(offset)` queda como `move_to(place + offset)` para no duplicar lógica. El puente expone `move_video_to`.

Alternativa descartada: varias llamadas a `move_video` desde la web. Entre una y otra puede empezar un trabajo, y el resultado sería un orden intermedio.

### A2. Arrastre en la web con eventos de puntero

Asa con icono de seis puntos y `aria-hidden` (el teclado usa los botones), `touch-action: none` en el asa para que el dedo no desplace la página. `pointerdown` en el asa → captura del puntero, copia flotante de la fila y línea de destino calculada con los centros de las filas que esperan, limitada a su rango. Desplazamiento automático con `requestAnimationFrame` cerca de los bordes del contenedor desplazable. `pointerup` dentro → `moveVideoTo`; fuera o `Esc` → cancelar.

Mientras hay un arrastre, el panel no se repinta con los sondeos: se guarda la última cola recibida y se aplica al soltar. Si en esa cola el trabajo ya no espera, se cancela el arrastre con el aviso «ya no se puede mover».

## Risks / Trade-offs

- [El repintado por sondeo rompe el arrastre] → se suspende mientras dura (A2), con prueba.
- [WebView2 y pantallas táctiles] → verificación a mano en el `.exe` con ratón y con pantalla táctil si hay una disponible.
