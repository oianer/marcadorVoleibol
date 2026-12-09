# match-presentation Specification

## Purpose

Presentar el partido antes de que empiece la grabación, con una portada y la alineación de los equipos, ambas opcionales.

## Requirements

### Requirement: Presentación opcional
El sistema MUST permitir activar por separado la portada y la alineación. Las dos MUST estar desactivadas por defecto.

#### Scenario: Sin presentación
- **WHEN** ninguna está activada
- **THEN** el vídeo empieza directamente en la grabación, como sin esta función

#### Scenario: Solo la alineación
- **WHEN** se activa solo la alineación
- **THEN** el vídeo empieza por ella y sigue con la grabación

### Requirement: Datos de la portada
La portada MUST mostrar los escudos y nombres de los dos equipos y, de los que estén rellenos, nombre del partido, competición, categoría, fecha, hora, lugar y una línea de texto libre.

#### Scenario: Datos incompletos
- **WHEN** no se ha indicado el lugar
- **THEN** la portada no muestra ni el dato ni un hueco

#### Scenario: Equipo sin escudo
- **WHEN** un equipo no tiene escudo
- **THEN** aparece solo su nombre

#### Scenario: Texto largo
- **WHEN** un texto no cabe
- **THEN** se reduce hasta caber, sin cortarse ni solaparse

### Requirement: Alineación
El sistema MUST permitir indicar por equipo hasta 14 jugadoras con dorsal, nombre y marca de líbero, y mostrarlas en una columna por equipo, ordenadas como estén en la lista.

#### Scenario: Un solo equipo
- **WHEN** solo un equipo tiene jugadoras
- **THEN** se muestra solo su columna, centrada

#### Scenario: Dorsal repetido
- **WHEN** se repite un dorsal en el mismo equipo
- **THEN** se rechaza y se explica

#### Scenario: Líbero
- **WHEN** una jugadora está marcada como líbero
- **THEN** aparece señalada con «L»

#### Scenario: Sin jugadoras
- **WHEN** la alineación está activada pero ningún equipo tiene jugadoras
- **THEN** se avisa antes de generar el vídeo y no se incluye esa pantalla

### Requirement: Duración
El sistema MUST permitir indicar cuánto dura cada pantalla, de 3 a 30 segundos, con 8 para la portada y 10 para la alineación por defecto. La portada va primero.

#### Scenario: Por defecto
- **WHEN** se activan las dos sin cambiar nada
- **THEN** la grabación empieza a los 18 segundos del vídeo final

### Requirement: Aspecto y vista previa
Las pantallas MUST usar los colores y la tipografía del diseño en uso, y MUST poder verse en la aplicación tal como saldrán antes de generar el vídeo.

#### Scenario: Cambiar el diseño
- **WHEN** el usuario cambia la tipografía del diseño
- **THEN** la vista previa de la presentación la refleja

#### Scenario: Vídeo con otras proporciones
- **WHEN** el vídeo no es 16:9
- **THEN** la pantalla se ve entera y centrada, y el resto con el color de fondo

### Requirement: Los tiempos no cambian
Los tiempos de los eventos MUST seguir refiriéndose al vídeo original, con o sin presentación.

#### Scenario: Punto
- **WHEN** hay 18 segundos de presentación y un punto en 05:00
- **THEN** el marcador cambia en el mismo momento del juego, en 05:18 del vídeo final

#### Scenario: Anotar con el reproductor
- **WHEN** la presentación está activada y se toma un tiempo en el reproductor
- **THEN** el reproductor muestra la grabación original, sin presentación, y el tiempo se refiere a ella
