# video-playback Specification

## Purpose

Ver en la aplicación el vídeo del partido, para tomar de él los tiempos y comprobar el marcador antes de generar el resultado.

## Requirements

### Requirement: Ver el vídeo del proyecto
El sistema MUST reproducir el vídeo del proyecto desde el registro y desde la cronología, conservando el momento al cambiar de sección.

#### Scenario: Cambiar de sección
- **WHEN** el vídeo está en 12:30 y el usuario pasa del registro a la cronología
- **THEN** sigue en 12:30

#### Scenario: Sin vídeo
- **WHEN** el proyecto no tiene vídeo
- **THEN** se ofrece elegirlo, con un botón con el icono de una película

#### Scenario: Formato que no se puede reproducir
- **WHEN** la aplicación no puede reproducir el archivo
- **THEN** se explica, se puede anotar, poner los tiempos en la cronología y generar el vídeo igualmente

#### Scenario: Duración
- **WHEN** se abre un vídeo
- **THEN** la duración del vídeo del proyecto se rellena con la suya

### Requirement: Controlar la reproducción
El reproductor MUST permitir reproducir, pausar y moverse por el vídeo con sus controles y con el teclado: `Espacio` para reproducir o pausar y las flechas izquierda y derecha para retroceder o avanzar 5 segundos.

#### Scenario: Retroceder
- **WHEN** el vídeo está en 12:30 y se pulsa la flecha izquierda
- **THEN** pasa a 12:25

#### Scenario: Escribiendo
- **WHEN** el usuario escribe en un campo
- **THEN** esas teclas no actúan sobre el vídeo

### Requirement: Marcador sobre el vídeo
El reproductor MUST mostrar sobre el vídeo el marcador que se verá en el resultado en ese instante, con su diseño, posición y periodo de visibilidad, y permitir ocultarlo.

#### Scenario: Comprobar un punto
- **WHEN** hay un punto en 12:30 y el vídeo pasa por ese momento
- **THEN** el marcador cambia en 12:30

#### Scenario: Retroceder
- **WHEN** el usuario retrocede a antes de ese punto
- **THEN** el marcador vuelve a mostrar el anterior

#### Scenario: Eventos sin tiempo
- **WHEN** quedan eventos sin tiempo
- **THEN** se avisa de que el marcador mostrado puede no ser el definitivo

### Requirement: Completar tiempos pendientes
Con un vídeo abierto, el sistema MUST permitir poner tiempo a los eventos que no lo tienen: indica cuál toca, en el orden de la cronología, y con una sola acción le asigna el momento actual del vídeo y pasa al siguiente.

#### Scenario: Siguiente
- **WHEN** hay tres eventos sin tiempo y se asigna el primero en 03:10
- **THEN** queda en 03:10 y se indica el segundo

#### Scenario: Punto que cierra el set
- **WHEN** se asigna tiempo al punto que cierra un set
- **THEN** el final de ese set recibe el mismo tiempo

#### Scenario: Equivocación
- **WHEN** el usuario deshace
- **THEN** el último evento asignado vuelve a quedar sin tiempo

### Requirement: Ir al momento de un evento
Con un vídeo abierto, la cronología MUST permitir ir al momento de cualquier evento que tenga tiempo.

#### Scenario: Revisar
- **WHEN** el usuario pide ver un punto registrado en 12:30
- **THEN** el vídeo se sitúa en 12:25, para ver la jugada

### Requirement: Tamaño del reproductor
En «Marcador», el vídeo MUST aprovechar el alto de la ventana que dejan libre los controles, con un mínimo de un tercio del alto, de modo que al maximizar la ventana crezca.

#### Scenario: Ventana maximizada
- **WHEN** se maximiza la ventana en una pantalla de 1920x1080
- **THEN** el vídeo se ve más alto que con la ventana a su tamaño inicial

### Requirement: Reproductor ampliado
El reproductor MUST ofrecer un botón «Ampliar» que muestra el vídeo, con su marcador, a toda la ventana. Los atajos MUST funcionar igual. `Escape`, «Reducir» o cambiar de sección MUST volver al tamaño normal.

#### Scenario: Ampliar
- **WHEN** se pulsa «Ampliar»
- **THEN** el vídeo y su marcador ocupan toda la ventana, por encima de la cabecera y de la barra de estado

#### Scenario: Salir
- **WHEN** se pulsa `Escape` en el modo ampliado
- **THEN** el reproductor vuelve a su sitio con los controles de siempre debajo

### Requirement: Controles flotantes
En el modo ampliado MUST flotar encima del vídeo, abajo, una barra con los controles básicos: punto para cada equipo, tiempo muerto de cada uno, «Deshacer», «Finalizar set» cuando proceda, reproducir o pausar, barra de tiempo y «Reducir». La barra MUST ocultarse tras unos segundos sin mover el ratón y volver al moverlo o al usar el teclado.

#### Scenario: Anotar ampliado
- **WHEN** con el vídeo en marcha se pulsa el punto del local en la barra flotante
- **THEN** se registra el punto con el momento del vídeo y el marcador sobre el vídeo se actualiza sin salir del modo ampliado

#### Scenario: Barra que se oculta
- **WHEN** en el modo ampliado no se mueve el ratón durante unos segundos
- **THEN** la barra se oculta y vuelve al mover el ratón
