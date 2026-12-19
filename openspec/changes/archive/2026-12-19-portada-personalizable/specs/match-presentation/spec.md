# Spec Delta

## MODIFIED Requirements

### Requirement: Datos de la portada
La portada MUST mostrar los escudos y nombres de los dos equipos y, de los que estén rellenos, nombre del partido, competición, categoría, fecha, hora, lugar y una línea de texto libre, cada uno como un elemento que se puede ocultar, mover y ajustar en el editor de la portada.

#### Scenario: Datos incompletos
- **WHEN** no se ha indicado el lugar
- **THEN** la portada no muestra ni el dato ni un hueco

#### Scenario: Equipo sin escudo
- **WHEN** un equipo no tiene escudo
- **THEN** aparece solo su nombre

#### Scenario: Texto largo
- **WHEN** un texto no cabe
- **THEN** se reduce hasta caber, sin cortarse ni solaparse

#### Scenario: Elemento oculto
- **WHEN** la competición está rellena pero su elemento está oculto
- **THEN** la portada no la muestra

### Requirement: Duración
El sistema MUST permitir indicar cuánto dura cada pantalla, de 3 a 30 segundos, con 8 para la portada y 10 para la alineación por defecto. Las pantallas que van antes de la grabación se muestran en orden: la portada, si va antes, y después la alineación. Una portada encima del vídeo MUST NOT alargarlo.

#### Scenario: Por defecto
- **WHEN** se activan las dos sin cambiar nada
- **THEN** la grabación empieza a los 18 segundos del vídeo final

#### Scenario: Portada encima del vídeo y alineación
- **WHEN** la portada va encima del vídeo durante 8 segundos y la alineación dura 10
- **THEN** el vídeo empieza por la alineación, la grabación empieza a los 10 segundos y la portada se ve sobre ella de 10 a 18

#### Scenario: Solo la portada encima del vídeo
- **WHEN** solo está activada la portada, encima del vídeo
- **THEN** el vídeo final dura lo mismo que la grabación

### Requirement: Aspecto y vista previa
Las pantallas MUST usar por defecto los colores y la tipografía del diseño en uso, salvo lo que se haya cambiado en el editor de la portada, y MUST poder verse en la aplicación tal como saldrán antes de generar el vídeo.

#### Scenario: Cambiar el diseño
- **WHEN** el usuario cambia la tipografía del diseño y la portada no tiene otra elegida
- **THEN** la vista previa de la presentación la refleja

#### Scenario: Tipografía propia
- **WHEN** el nombre del partido tiene otra tipografía elegida en el editor y se cambia la del diseño
- **THEN** el nombre del partido conserva la suya

#### Scenario: Vídeo con otras proporciones
- **WHEN** el vídeo no es 16:9 y la portada va antes de la grabación
- **THEN** la pantalla se ve entera y centrada, y el resto con el color de fondo

#### Scenario: Encima de un vídeo con otras proporciones
- **WHEN** el vídeo no es 16:9 y la portada va encima de él
- **THEN** la portada se ve entera y centrada, y alrededor se ve la grabación

### Requirement: Los tiempos no cambian
Los tiempos de los eventos MUST seguir refiriéndose al vídeo original, con o sin presentación.

#### Scenario: Punto
- **WHEN** hay 18 segundos de presentación antes de la grabación y un punto en 05:00
- **THEN** el marcador cambia en el mismo momento del juego, en 05:18 del vídeo final

#### Scenario: Portada encima del vídeo
- **WHEN** la única pantalla es la portada encima del vídeo y hay un punto en 05:00
- **THEN** el marcador cambia en 05:00 del vídeo final

#### Scenario: Anotar con el reproductor
- **WHEN** la presentación está activada y se toma un tiempo en el reproductor
- **THEN** el reproductor muestra la grabación original, sin presentación, y el tiempo se refiere a ella

## ADDED Requirements

### Requirement: Portada antes o encima del vídeo
El sistema MUST permitir elegir si la portada va antes de la grabación, como pantalla aparte, o encima de la grabación, y en ese caso desde qué momento de ella, al principio por defecto. Encima del vídeo, el fondo MUST poder ser transparente o tener la opacidad elegida, y la portada MUST entrar y salir con un fundido de medio segundo.

#### Scenario: Encima, transparente
- **WHEN** la portada va encima del vídeo con fondo transparente
- **THEN** durante su duración se ven a la vez la grabación y los elementos de la portada

#### Scenario: Encima, desde otro momento
- **WHEN** se indica que la portada empiece en 00:40 de la grabación
- **THEN** se ve de 00:40 a 00:48 sobre la grabación

#### Scenario: Momento fuera del vídeo
- **WHEN** el momento indicado más la duración pasa del final de la grabación
- **THEN** se avisa antes de generar el vídeo y no se permite

### Requirement: Marcador oculto bajo la portada
Mientras la portada se ve encima del vídeo, el marcador MUST NOT verse; antes y después, según su intervalo de visibilidad.

#### Scenario: Marcador desde el principio
- **WHEN** el marcador está visible desde el inicio del vídeo y la portada va encima de 00:00 a 00:08
- **THEN** el marcador aparece a las 00:08, con el estado que corresponda a ese momento
