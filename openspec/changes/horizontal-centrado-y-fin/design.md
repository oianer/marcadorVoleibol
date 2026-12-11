# Design

## Context

- En horizontal (`@media (orientation: landscape) and (max-height: 30rem)`), `.live` es una rejilla de tres columnas; la central lleva `set`, `swap`, `bar` y `msg` en filas `auto` y la última, la de los avisos, absorbe el resto: el grupo queda pegado arriba.
- Con el partido terminado, `:has(.live-summary:not([hidden]))` pasa a dos columnas: el resumen a la izquierda y `bar` y `msg` en la derecha, con `.live-actions` en columna.
- El título «Partido terminado» es el `h1` de `matchEnd`, que también usa la pantalla de seguir. El recuadro del resultado en sets (`.live-result`) se oculta con `visibility: hidden` al terminar, para conservar el hueco de la franja.

## Goals / Non-Goals

**Goals:** centrar el grupo central y dejar el fin de partido como en vertical, con el título arriba.

**Non-Goals:** tocar la disposición vertical, la de ordenador o la pantalla de seguir.

## Decisions

### D1. Columna central centrada con dos filas elásticas

Las filas pasan a `auto minmax(0, 1fr) auto auto auto minmax(0, 1fr)`: la franja, un hueco elástico, el grupo (`set`, `swap`, `bar`) y otro hueco elástico, donde van los avisos, alineados arriba. Los dos huecos miden lo mismo (`minmax(0, 1fr)` ignora el contenido), así que el grupo queda centrado entre la franja y el borde inferior, con o sin avisos. Las zonas de equipo ocupan de la segunda fila a la última.

Alternativa descartada: `align-content: center` en una sola celda que agrupe los tres elementos; obligaría a un contenedor nuevo en el DOM sin ganar nada.

### D2. Título del fin de partido en la franja

El recuadro del resultado en sets lleva un `h1` «Partido terminado», oculto por defecto. Al terminar, en horizontal, el recuadro conserva su sitio pero sin fondo, muestra solo ese título y oculta el resultado en sets y su etiqueta; el `h1` de la ventana de fin de partido se oculta en horizontal (en la pantalla de anotar, no en la de seguir). En cada orientación hay un único `h1` visible: el otro está con `display: none` o con `visibility: hidden`, fuera del árbol de accesibilidad. En vertical todo sigue igual.

### D3. Botones debajo del resultado

Terminado, en horizontal la rejilla pasa a una columna: franja, resumen elástico, avisos y barra. Los botones de la barra van en una fila, de ancho acotado (`max-width: 24rem`) y centrados, no a todo el ancho de la ventana. Los avisos van sobre la barra y, si no hay, no ocupan hueco. La ventana de fin de partido gana el ancho y pierde el título, así que cabe sin desplazarse a 640 × 360.

### D4. Pantalla completa

Botón `live-fullscreen` en la franja (`live-top`), a la derecha de «Compartir», solo con icono como los demás de la franja; su texto («Maximizar» o «Minimizar», según `fullscreenchange`) queda para los lectores de pantalla. Llama a `requestFullscreen({ navigationUI: 'hide' })` sobre `<html>` y a `exitFullscreen()`. Se oculta (`hidden`) si `document.fullscreenEnabled` es falso, y por CSS fuera del móvil en horizontal (la misma condición que el resto de la disposición horizontal), de modo que en el ordenador no sale. La columna de la franja que lo aloja se compensa con un margen en el resultado, que sigue centrado en la ventana. Al salir de anotar se sale de la pantalla completa.

El aviso que Chrome de Android muestra al entrar en pantalla completa («Para salir…») es del navegador: la web no puede quitarlo ni cerrarlo. Solo lo evitaría instalar la web como aplicación (manifiesto con `display: fullscreen`), que queda fuera de este cambio.

Se descartó ponerlo en la columna central, abajo: con la barra de direcciones visible la ventana es más baja (300 px o menos) y no queda hueco; en «Set ganado» ni siquiera a 360 px. La franja no depende de la altura. Se descartó también superponerlo en la esquina, como en YouTube: taparía el tiempo muerto de un equipo.
