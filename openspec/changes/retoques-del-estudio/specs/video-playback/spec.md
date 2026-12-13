# Spec Delta

## ADDED Requirements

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
