# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Contenido del recuadro «Portada»
Con la portada activada, su recuadro MUST mostrar, en este orden y dentro del mismo recuadro: «Dónde va» (y «Empieza en» si va encima del vídeo), la duración en segundos, «Plantilla» con su desplegable y «Restablecer», y los apartados plegables «Fondo», «Mostrar», «Personalizar elementos» y «Añadir». Ninguna de estas opciones MUST ir en un recuadro propio.

#### Scenario: Portada activada
- **WHEN** se abre «Diseño» en un proyecto nuevo
- **THEN** el recuadro «Portada» muestra el interruptor activado, «Dónde va», la duración, «Plantilla» y los cuatro apartados plegados, todo en el mismo recuadro blanco
