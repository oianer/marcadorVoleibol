# Design

## Context

- `matchImage(share, logo)` dibuja en `<canvas>` con constantes de color del tema oscuro (`CANVAS`, `SURFACE`, `TEXT`…).
- El tema de anotar, seguir y estadísticas lo pone `createLiveThemeToggle` como clase `theme-light` o `theme-dark` en `<html>`; la hoja «Compartir» se abre siempre desde una de esas pantallas.
- `shareImageFile` y `sharePdfFile` se llaman al abrir la hoja (`openShareMenu`), no al elegir la opción.

## Goals / Non-Goals

**Goals:** que la imagen compartida tenga el tema de la ventana desde la que se pidió.

**Non-Goals:** cambiar el PDF, el formato PNG, o ofrecer elegir el tema de la imagen aparte.

## Decisions

### D1. El tema se lee de `<html>`, al abrir la hoja

`openShareMenu` pregunta si `<html>` lleva `theme-dark`: es lo que la persona está viendo, también si el navegador no pudo guardar la elección en `localStorage`. Sin la clase, claro, como el resto de pantallas. La hoja es modal, así que el tema no puede cambiar mientras se prepara la imagen.

Alternativa descartada: `loadLiveTheme()`. Lee lo guardado, que puede diferir de lo que se ve si falló el guardado.

### D2. Dos paletas, un solo dibujo

`matchImage` recibe `theme: 'light' | 'dark'` y elige una paleta con los mismos nombres de color; el dibujo no cambia. Los valores de la paleta clara son los de `.theme-light` de `tokens.css`; los de la oscura, los que ya había. El separador y el contorno de los recuadros usan una opacidad algo mayor que en la web, como ya se hacía en oscuro, para que se vean en una imagen fija y reducida.

### D3. El círculo del logotipo y los recuadros no cambian

El logotipo va sobre su círculo blanco en los dos temas (la flecha es azul marino). En claro, sobre el fondo gris claro, el círculo se ve con el contorno tenue de siempre. Los recuadros de los equipos mantienen su color y su cifra blanca o negra según se lea mejor.
