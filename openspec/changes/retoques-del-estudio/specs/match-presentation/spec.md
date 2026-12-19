# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Nombre del partido en su propia línea
En «Partido», el campo «Nombre del partido (obligatorio)» MUST ir debajo de su etiqueta, a todo el ancho del grupo, como «Texto libre para la portada (una línea)».

#### Scenario: Nombre largo
- **WHEN** se escribe «Liga Vasca Cadete Femenina · Jornada 12»
- **THEN** se ve entero en el campo, debajo de la etiqueta
