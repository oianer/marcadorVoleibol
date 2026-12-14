# Design

## Context

- `createLiveThemeToggle(signal)` lee y guarda el tema en `localStorage` (`volleyscore.live-theme`, claro por defecto), pone `theme-light` o `theme-dark` en `<html>` y las quita al abortar la señal de la pantalla.
- La cabecera (`app.ts`) se crea una vez y persiste entre pantallas; la portada de la web no pone ninguna clase de tema, así que sigue `prefers-color-scheme`.

## Goals / Non-Goals

**Goals:** elegir el tema en la portada y que valga dentro del marcador.

**Non-Goals:** tocar el `.exe`, los proyectos disputados o el modo de la vista previa del diseño.

## Decisions

### D1. Una sola elección compartida

La portada usa la misma clave que anotar y seguir. Es lo más simple y cumple por construcción que la portada «manda»: al entrar siempre se ve lo elegido en ella, nunca dos valores distintos. Lo que se cambie dentro del marcador queda guardado y se ve también al volver a la portada.

Alternativa descartada: dos ajustes (uno de portada y otro del marcador) con la portada sobrescribiendo al marcador al entrar; obligaría a decidir cuándo gana cada uno y a guardar dos valores que casi siempre coinciden.

### D2. La portada y el formulario parten de claro

Sin elección guardada, se ven en claro, como anotar y seguir. Seguir el sistema en la portada y no dentro haría que, con el móvil en oscuro, la portada y el marcador se vieran distintos sin que nadie lo haya elegido.

### D3. Botón en la cabecera, en la portada y el formulario de partido nuevo

El formulario de partido nuevo (`live-new`) también lleva cabecera y, sin esto, se vería con el tema del sistema entre una portada y un anotar con el elegido. `startApp` crea el botón al pintar la ruta `home` o `live-new` con la web (`context.live !== null`), lo añade al final de la fila de la cabecera con `margin-left: auto` y lo quita al abortar la señal de esa pantalla. Así la señal pone y quita las clases de `<html>` y no queda tema fijado al salir a otra pantalla. Los proyectos y el `.exe` no lo muestran.
