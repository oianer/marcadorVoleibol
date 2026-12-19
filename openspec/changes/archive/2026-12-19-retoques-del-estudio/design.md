# Design

## Context

- Los campos del estudio no tienen borde: se distinguen solo por el fondo y, dentro de una fila de lista (`.ios-row--field`), el fondo es transparente, así que no se ve dónde escribir (`components.css`). «Anotar» ya resolvió lo mismo con `box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 45%, transparent)` en los nombres de los equipos (`live.css`).
- Los títulos de grupo (`.ios-group__title`) y las etiquetas de nota usan `--text-secondary` (60 % de opacidad). En la portada web, «Código del partido» usa `color-mix(in srgb, var(--text-primary) 75%, transparent)` (`shell.css`).
- El campo del nombre en la cabecera (`project-title.ts`) es un `.ios-field`, pensado para ir dentro de una fila: sin fondo ni línea.
- En «Diseño», `design-controls.ts` pone los cuatro colores generales sueltos en «Apariencia», junto a la tipografía y el acabado. Con `useTeamColors`, el marcador sigue usando `design.colors.background` (fondo de la caja) y `design.colors.text` (resultados de los sets perdidos), y la presentación usa fondo, texto y el secundario en el número de la alineación.
- `.player-screen` mide como mucho `34vh` de alto (`player.css`).
- Valores por defecto: `presentation.ts` (`cover.enabled: false`) y `create-project.ts` (`overlay.start: 'first_set_start'`).

Motivación y alcance: ver `proposal.md`.

## Goals / Non-Goals

**Goals:**
- Un solo estilo de campo editable para todo el estudio, definido una vez en `components.css`.
- Cambios de aspecto sin tocar el formato del proyecto ni el renderer.

**Non-Goals:**
- Cambiar «Anotar», «Seguir» ni la portada web, salvo que hereden la regla común sin cambiar su aspecto.
- Pantalla completa del sistema (Fullscreen API) en el modo ampliado.

## Decisions

### D1. Línea fina en todos los campos editables

La regla común de campos añade, en reposo, `box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 45%, transparent)`; con el foco sigue el anillo de 3 px; con error, el de `--status-live`. Se aplica a `input` de texto, número, fecha, hora, búsqueda y sin tipo, y a `textarea`; no a desplegables, interruptores, casillas, colores ni archivos, que ya se reconocen. Dentro de `.ios-row--field`, el campo conserva el fondo transparente pero lleva la línea y un pequeño margen vertical para que no toque los divisores. El campo desactivado o de solo lectura no la lleva. Se revisan «Anotar» y la portada web para que no cambien (ya tienen su propia línea o fondo).

El nombre de la cabecera deja de ser `.ios-field` y usa la regla común, con un ancho mínimo de unos 16 caracteres.

### D2. Títulos de grupo

Un token nuevo `--text-label: color-mix(in srgb, var(--text-primary) 75%, transparent)` en claro y en oscuro; lo usan `.ios-group__title` y las etiquetas que hoy van encima del campo en gris de nota. El color de los textos de nota (`.ios-group__footer`) no cambia. El token lo reutiliza también `.menu > .panel .form label > span` en la portada, sin su peso de fuente.

### D3. Filas de «Partido» y «Equipos»

- «Nombre del partido (obligatorio)» usa `.ios-row--stacked`, como «Texto libre para la portada (una línea)».
- Las duraciones usan una clase `.ios-row--short` con el campo a `5ch` más el relleno, alineado a la derecha y sin saltar de línea: la etiqueta se acorta con puntos suspensivos si de verdad no cabe. Las dos filas comparten la clase, así que miden lo mismo.
- «Nombre corto para marcador (opc.)» con `maxLength = 3` y `.ios-row--short`. Un nombre corto guardado con más de 3 caracteres se conserva y se muestra entero; al editarlo ya no se puede alargar. «Nombre» y «Abreviatura» comparten un ancho fijo de campo (el del nombre), de modo que los dos bordes coinciden.

### D4. «Sets» enmarcado

Cada opción («Este partido usa otras reglas» y «El vídeo no empieza al principio del partido») es un único `.ios-list`: la casilla es su primera fila y lo que despliega va dentro, separado por divisores, en lugar de ir fuera del recuadro. «Sets anteriores» es un subgrupo con su título y una fila por set («Set 1»: local – visitante), los dos campos de un set juntos. El aviso de error deja de ir al final del formulario: cada opción tiene el suyo, como pie de su recuadro, y los campos que faltan se marcan con `aria-invalid` (línea roja de D1) y `aria-describedby` hacia el aviso.

### D5. Colores anidados en «Apariencia»

Orden del grupo: «Usar los colores de cada equipo», sus colores anidados (sangría y divisor propio), «Tipografía» y «Acabado». Desactivado: «Principal», «Secundario», «Fondo» y «Texto». Activado: solo «Fondo» y «Texto», porque siguen usándose en la caja y en la presentación. Ocultar no cambia los valores guardados. Se quitan los pies de «Apariencia» y «Posición y escala». En «Cuándo se ve», el resumen solo aparece si el marcador no llegará a verse (aviso con ⚠).

### D6. Valores por defecto

Solo en proyectos nuevos: `presentation.cover.enabled = true` y `overlay.start = 'video_start'`. La lectura de proyectos existentes y de ZIP antiguos no completa con estos valores: si falta el dato, se sigue leyendo como hasta ahora.

### D7. Reproductor más grande y modo «Ampliar»

- En tamaño normal, `.player-screen` pasa de `34vh` a la altura disponible menos la del panel de botones básicos, con un mínimo de `34vh` (`clamp`), de modo que al maximizar la ventana el vídeo crece.
- Un botón «Ampliar» (icono de expandir) en la barra del reproductor activa una clase en la vista: el reproductor pasa a `position: fixed` sobre toda la ventana, por encima de la cabecera y de la barra de estado, con fondo negro y el vídeo encajado (`object-fit: contain`). No usa la pantalla completa del sistema: en WebView2 su comportamiento depende de la ventana, y maximizar ya da el tamaño máximo.
- Controles flotantes, en una barra translúcida (`.glass-bar`) al pie: punto para cada equipo con su nombre y color, «Deshacer», reproducir/pausa, barra de tiempo y «Reducir». Tiempos muertos y «Finalizar set» también, porque sin ellos habría que salir en cada parada. Se ocultan tras 3 s sin mover el ratón y reaparecen al moverlo o con el teclado.
- Los atajos de teclado siguen funcionando igual. `Escape` o «Reducir» vuelven al tamaño normal. Al cambiar de sección se sale del modo ampliado.

## Risks / Trade-offs

- [La línea en todos los campos puede cargar pantallas con muchos números, como «Diseño»] → color al 45 % y 1 px, el mismo que ya se aprobó en «Anotar»; se revisa con capturas.
- [Un nombre corto antiguo de más de 3 caracteres no cabría en el campo estrecho] → se muestra entero con desplazamiento dentro del campo; no se recorta ni se avisa.
- [Controles flotantes que tapan el marcador del vídeo] → se ocultan solos y se colocan abajo; el marcador suele ir arriba.
