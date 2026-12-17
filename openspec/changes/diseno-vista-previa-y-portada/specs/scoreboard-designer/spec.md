# Spec Delta

## MODIFIED Requirements

### Requirement: Ir y volver entre el marcador y el diseño
Junto al botón de elegir vídeo, el programa MUST ofrecer «Modificar diseño», con un icono de paleta, que lleva a «Diseño». «Diseño» MUST NOT ofrecer un botón para volver a «Marcador»: se vuelve con su pestaña.

#### Scenario: Ida y vuelta
- **WHEN** en «Marcador» se pulsa «Modificar diseño» y después la pestaña «Marcador»
- **THEN** se ve «Diseño» y se vuelve a «Marcador», con el vídeo en el mismo momento

#### Scenario: Sin botón de vuelta
- **WHEN** se abre «Diseño»
- **THEN** no aparece «Modificar valores marcador»

### Requirement: Vista previa
El sistema MUST mostrar una vista previa con datos del proyecto, actualizada al instante con cada cambio, a 1280x720, 1920x1080 y 3840x2160, o sobre un fotograma del vídeo del proyecto, con sus proporciones. La resolución MUST elegirse con el desplegable «Resolución» del recuadro «Formato». Bajo él, «Momento» MUST permitir elegir un evento de la cronología, y MUST verse solo si hay algún evento anotado.

#### Scenario: Cambiar una propiedad
- **WHEN** el usuario cambia un color
- **THEN** la vista previa lo refleja de inmediato

#### Scenario: Momento del partido
- **WHEN** hay eventos anotados y el usuario elige uno en «Momento»
- **THEN** la vista previa muestra el marcador de ese momento

#### Scenario: Sin eventos
- **WHEN** el proyecto no tiene ningún evento
- **THEN** «Formato» muestra «Resolución» pero no «Momento», y la vista previa muestra el estado inicial

#### Scenario: Sobre el vídeo
- **WHEN** el proyecto tiene vídeo y el usuario entra en el diseñador
- **THEN** el marcador se ve, y se puede arrastrar, sobre el fotograma en que estaba

### Requirement: Nombre que se muestra
El sistema MUST permitir elegir en cada diseño, en cualquiera de los dos formatos, si de los equipos se muestra el nombre completo, la abreviatura o el nombre corto, en ese orden. En un diseño nuevo MUST estar elegida la abreviatura; los diseños ya creados MUST conservar lo que tenían. Si un equipo no tiene el elegido, se muestra su nombre completo.

#### Scenario: Diseño nuevo
- **WHEN** se crea un proyecto, o un diseño con «Nuevo»
- **THEN** «Nombre que se muestra» ofrece «Nombre completo», «Abreviatura» y «Nombre corto», con «Abreviatura» elegida

#### Scenario: Diseño anterior
- **WHEN** se abre un proyecto cuyo diseño muestra el nombre corto
- **THEN** sigue elegido «Nombre corto»

#### Scenario: Apilado estrecho
- **WHEN** en el apilado se elige la abreviatura
- **THEN** las dos filas muestran las abreviaturas y el marcador es más estrecho

#### Scenario: Sin nombre corto
- **WHEN** se elige el nombre corto y un equipo no lo tiene
- **THEN** de ese equipo se muestra el nombre completo

### Requirement: Colores generales anidados
En «Apariencia», tras el interruptor «Usar los colores de cada equipo», «Principal» y «Secundario» MUST ir anidados bajo él y verse solo con el interruptor desactivado. «Fondo» y «Texto» MUST ir después, al mismo nivel que el interruptor y siempre visibles, porque se usan en la caja del marcador y en la presentación en ambos casos. Siguen «Tipografía» y «Acabado». Ocultar un color MUST NOT cambiar su valor.

#### Scenario: Colores de cada equipo
- **WHEN** está activado «Usar los colores de cada equipo»
- **THEN** bajo el interruptor no hay colores anidados, y después se ven «Fondo», «Texto», «Tipografía» y «Acabado», sin sangría

#### Scenario: Colores generales
- **WHEN** se desactiva el interruptor
- **THEN** aparecen anidados bajo él «Principal» y «Secundario», con los valores que tenían, y «Fondo» y «Texto» siguen sin sangría

### Requirement: Columna de la vista previa en «Diseño»
En una ventana ancha, la columna izquierda de «Diseño» MUST llevar, de arriba abajo, la sección «Vista previa», el recuadro «Portada» y el recuadro «Alineación». La columna derecha MUST llevar los diseños guardados y sus ajustes, empezando por «Formato». En una ventana estrecha MUST verse todo en una sola columna, con la vista previa arriba, fija mientras se baja, y «Portada» y «Alineación» al final.

#### Scenario: Ventana ancha
- **WHEN** se abre «Diseño» en una ventana de 1280 px de ancho
- **THEN** a la izquierda están «Vista previa», «Portada» y «Alineación», y a la derecha «Diseño», «Formato» con la resolución y los demás ajustes

#### Scenario: Ventana estrecha
- **WHEN** se abre «Diseño» en un móvil en vertical
- **THEN** la vista previa queda arriba y «Portada» y «Alineación» aparecen después de los ajustes del marcador

## ADDED Requirements

### Requirement: Sección «Vista previa» con interruptor
«Diseño» MUST mostrar una sola ventana de vista previa, en una sección «Vista previa» con un interruptor «Partido», «Portada» y «Alineación». «Partido» MUST estar elegido al entrar y mostrar el marcador sobre el vídeo o la cuadrícula, que se puede arrastrar; «Portada», la portada que se puede editar; «Alineación», la pantalla de la alineación. Las tres MUST poderse elegir aunque la portada o la alineación no vayan en el vídeo.

#### Scenario: Al entrar
- **WHEN** se abre «Diseño»
- **THEN** «Partido» está elegido y la ventana muestra el marcador

#### Scenario: Ver la portada
- **WHEN** se elige «Portada»
- **THEN** la misma ventana muestra la portada, y sus elementos se pueden seleccionar y mover

#### Scenario: Portada desactivada
- **WHEN** «Portada en el vídeo» está desactivada y se elige «Portada»
- **THEN** la ventana muestra cómo quedaría la portada

#### Scenario: Alineación vacía
- **WHEN** se elige «Alineación» y ningún equipo la tiene
- **THEN** la ventana indica que hay que añadirla en «Equipos»
