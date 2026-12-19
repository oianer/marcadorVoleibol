# match-presentation Specification

## Purpose

Presentar el partido antes de que empiece la grabación, con una portada y la alineación de los equipos, ambas opcionales.

## Requirements

### Requirement: Presentación opcional
El sistema MUST permitir activar por separado la portada y la alineación. En un proyecto nuevo, la portada MUST estar activada y la alineación desactivada. Los proyectos ya creados MUST conservar lo que tenían.

#### Scenario: Proyecto nuevo
- **WHEN** se crea un proyecto
- **THEN** «Portada en el vídeo» está activada y «Alineación en el vídeo» no

#### Scenario: Proyecto anterior
- **WHEN** se abre un proyecto guardado con la portada desactivada
- **THEN** sigue desactivada

#### Scenario: Sin presentación
- **WHEN** ninguna está activada
- **THEN** el vídeo empieza directamente en la grabación, como sin esta función

#### Scenario: Solo la alineación
- **WHEN** se activa solo la alineación
- **THEN** el vídeo empieza por ella y sigue con la grabación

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

### Requirement: Alineación
El sistema MUST permitir indicar por equipo una alineación de hasta 14 deportistas con dorsal, nombre, marca de líbero y marca de capitanía, como mucho una de capitanía por equipo, y mostrarlos en una columna por equipo, ordenados como estén en la lista. Los textos de la aplicación sobre la alineación MUST ser inclusivos.

#### Scenario: Un solo equipo
- **WHEN** solo un equipo tiene alineación
- **THEN** se muestra solo su columna, centrada

#### Scenario: Dorsal repetido
- **WHEN** se repite un dorsal en el mismo equipo
- **THEN** se rechaza y se explica

#### Scenario: Líbero
- **WHEN** alguien está marcado como líbero
- **THEN** aparece señalado con «L»

#### Scenario: Capitanía
- **WHEN** se marca la capitanía de alguien en un equipo que ya la tenía
- **THEN** la anterior se desmarca y la nueva aparece señalada con «C»

#### Scenario: Alineación vacía
- **WHEN** la alineación está activada pero ningún equipo la ha rellenado
- **THEN** se avisa antes de generar el vídeo y no se incluye esa pantalla

### Requirement: Duración
El sistema MUST permitir indicar cuánto dura cada pantalla, de 3 a 30 segundos, con 8 para la portada y 10 para la alineación por defecto. Las pantallas que van antes de la grabación se muestran en orden: la portada, si va antes, y después la alineación. Una portada encima del vídeo MUST NOT alargarlo. El campo de los segundos MUST ir en la misma línea que su etiqueta, con el ancho justo para dos cifras e igual en la portada y en la alineación.

#### Scenario: Por defecto
- **WHEN** se activan las dos sin cambiar nada
- **THEN** la grabación empieza a los 18 segundos del vídeo final

#### Scenario: Misma línea
- **WHEN** se abre «Partido» en una ventana de 1280 px de ancho
- **THEN** «Duración de la portada (segundos)» y «Duración de la alineación (segundos)» tienen su campo a la derecha, en la misma línea y del mismo ancho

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

### Requirement: Portada y alineación en «Diseño»
La portada y la alineación MUST configurarse en «Diseño», bajo la sección «Vista previa», cada una en un único recuadro: «Portada» y, debajo, «Alineación». Cada recuadro MUST empezar por su interruptor («Portada en el vídeo», «Alineación en el vídeo»); desactivado, el recuadro MUST plegarse y mostrar solo el interruptor, sin perder los ajustes. Sus avisos MUST ir al pie de su recuadro. «Partido» MUST NOT mostrarlas.

#### Scenario: Activar la portada
- **WHEN** en «Diseño» se activa «Portada en el vídeo» y se ponen 6 segundos
- **THEN** el vídeo empieza con 6 segundos de portada

#### Scenario: Plegar la portada
- **WHEN** se desactiva «Portada en el vídeo»
- **THEN** el recuadro «Portada» muestra solo el interruptor y, al volver a activarlo, reaparecen sus opciones con los valores que tenían

#### Scenario: Alineación
- **WHEN** se activa «Alineación en el vídeo»
- **THEN** su recuadro muestra «Duración de la alineación (segundos)»

#### Scenario: «Partido»
- **WHEN** se abre «Partido»
- **THEN** solo se ven los datos del partido y el formato, sin portada ni alineación

#### Scenario: Datos de la portada
- **WHEN** en «Partido» se cambia la competición y se vuelve a «Diseño» con «Portada» elegida en la vista previa
- **THEN** la vista previa muestra la nueva competición

### Requirement: Nombre del partido en su propia línea
En «Partido», el campo «Nombre del partido (obligatorio)» MUST ir debajo de su etiqueta, a todo el ancho del grupo, como «Texto libre para la portada (una línea)».

#### Scenario: Nombre largo
- **WHEN** se escribe «Liga Vasca Cadete Femenina · Jornada 12»
- **THEN** se ve entero en el campo, debajo de la etiqueta

### Requirement: Contenido del recuadro «Portada»
Con la portada activada, su recuadro MUST mostrar, en este orden y dentro del mismo recuadro: «Dónde va» (y «Empieza en» si va encima del vídeo), la duración en segundos, «Plantilla» con su desplegable y «Restablecer», y los apartados plegables «Fondo», «Mostrar», «Personalizar elementos» y «Añadir». Ninguna de estas opciones MUST ir en un recuadro propio.

#### Scenario: Portada activada
- **WHEN** se abre «Diseño» en un proyecto nuevo
- **THEN** el recuadro «Portada» muestra el interruptor activado, «Dónde va», la duración, «Plantilla» y los cuatro apartados plegados, todo en el mismo recuadro blanco
