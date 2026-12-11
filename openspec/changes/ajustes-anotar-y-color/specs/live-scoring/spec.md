# Spec Delta

## ADDED Requirements

### Requirement: Botones de la cabecera
En la cabecera de anotar, «Volver», el cambio de tema, los ajustes y «Compartir» MUST verse como botones en todo momento, distinguibles del texto y del resultado, y MUST cambiar de aspecto al pasar por encima y al pulsarlos. Cuando el cambio de tema y los ajustes van debajo de «Volver» y de «Compartir», cada uno MUST quedar centrado en vertical entre ese botón y el recuadro de puntos.

#### Scenario: Móvil
- **WHEN** se abre la pantalla de anotar en un móvil, en horizontal o en vertical
- **THEN** los cuatro tienen un fondo de botón

#### Scenario: Sol/luna y ajustes centrados
- **WHEN** la cabecera ocupa dos filas
- **THEN** el sol o la luna está a la misma distancia de «Volver» que del recuadro de puntos, y los ajustes a la misma distancia de «Compartir» que del recuadro

#### Scenario: Pulsar
- **WHEN** se mantiene pulsado «Compartir»
- **THEN** su fondo se oscurece mientras se pulsa

### Requirement: Deshacer y Rehacer en los dos temas
«Deshacer» (rojo) y «Rehacer» (verde) MUST leerse con claridad en el tema claro y en el oscuro, y deshabilitados MUST distinguirse de habilitados.

#### Scenario: Tema oscuro
- **WHEN** se anota en oscuro con algo que deshacer y algo que rehacer
- **THEN** los dos botones se distinguen del fondo y su texto se lee sin esfuerzo

### Requirement: Elegir el color de un equipo
Al empezar un partido y en los ajustes del partido, el color de cada equipo MUST elegirse en un selector de la web con estilo iOS: muestras de color, un botón centrado con icono de paleta y «Personalizar» en una sola línea y, separada por una línea, la fila «Color personalizado» con su muestra. «Cancelar» MUST ir a la izquierda en rojo y «Establecer» a la derecha como botón relleno con sombra. La ventana de color personalizado MUST permitir escribir el color en hexadecimal y tener los mismos botones en la misma posición.

#### Scenario: Elegir una muestra
- **WHEN** se toca la muestra roja y «Establecer»
- **THEN** el equipo pasa a rojo

#### Scenario: Personalizar
- **WHEN** en un móvil de 360 px de ancho se abre el selector
- **THEN** «Personalizar» se lee en una sola línea, con el icono de paleta

#### Scenario: Escribir el valor
- **WHEN** en la ventana de color personalizado se escribe «#1E90FF» y se pulsa «Establecer»
- **THEN** el equipo pasa a ese color y el selector lo muestra como color personalizado

#### Scenario: Valor no válido
- **WHEN** se escribe «#12G»
- **THEN** el campo se marca como no válido y «Establecer» queda deshabilitado

#### Scenario: Cancelar
- **WHEN** se elige otro color y se pulsa «Cancelar»
- **THEN** el equipo conserva su color

#### Scenario: Desde los ajustes
- **WHEN** se abre el color de un equipo desde el engranaje mientras se anota
- **THEN** aparece el mismo selector
