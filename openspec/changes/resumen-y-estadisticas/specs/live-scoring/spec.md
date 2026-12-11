# Spec Delta

## ADDED Requirements

### Requirement: Ventana de fin de partido
Cuando el partido termina, la pantalla de anotar MUST mostrar en lugar de las zonas de los equipos una ventana con el nombre de cada equipo en un recuadro de su color y sus sets ganados en grande, el ganador primero, y en la línea siguiente los parciales de cada set en ese mismo orden, separados por « / ». Debajo de la ventana MUST haber un botón «Estadísticas» y otro «Compartir», cada uno con su icono.

#### Scenario: Partido terminado
- **WHEN** el local gana 3-1 con sets 25-20, 23-25, 25-18 y 25-21
- **THEN** se ve el recuadro del local con «3» y el del visitante con «1», cada uno de su color, y debajo «25-20 / 23-25 / 25-18 / 25-21»

#### Scenario: Gana el visitante
- **WHEN** el visitante gana 3-0
- **THEN** su recuadro va primero y los parciales se escriben con sus puntos primero

#### Scenario: Deshacer el último punto
- **WHEN** con la ventana a la vista se pulsa «Deshacer»
- **THEN** la ventana desaparece y vuelven las zonas de los equipos

### Requirement: Título y cabecera al terminar
Con el partido terminado, la ventana de fin de partido MUST llevar encima el título «Partido terminado» y la cabecera MUST NOT mostrar el recuadro con el resultado en sets. Mientras se juega, el recuadro MUST verse.

#### Scenario: Cabecera al terminar
- **WHEN** se cierra el último set del partido
- **THEN** «Partido terminado» aparece sobre la ventana y el recuadro de la cabecera desaparece

#### Scenario: Cabecera al deshacer
- **WHEN** con la ventana a la vista se pulsa «Deshacer»
- **THEN** el recuadro de la cabecera vuelve a verse

### Requirement: Estadísticas del partido
«Estadísticas» MUST abrir una pantalla con «Volver» arriba a la izquierda y compartir arriba a la derecha; la fecha, la hora de inicio y la duración total del partido; el resultado en los colores de cada equipo; y, por cada set, su duración, el tanteo final de cada equipo y su cronología. MUST NOT mostrar más datos.

#### Scenario: Duraciones
- **WHEN** el primer punto del set 1 se anotó a las 11:01:20 y el set se cerró a las 11:26:46
- **THEN** el set 1 dura 25:26 y la cabecera muestra la fecha, «11:01» y la duración total

#### Scenario: Volver
- **WHEN** se pulsa «Volver» en «Estadísticas»
- **THEN** se vuelve a la ventana de fin de partido

### Requirement: Cronología de un set
La cronología de un set MUST tener dos filas, una por equipo. Cada punto MUST aparecer como el tanteo de quien lo gana, en su fila y en un recuadro de su color, en el orden en que se jugaron. Cada tiempo muerto MUST aparecer como un reloj en la fila del equipo que lo pidió, entre los dos puntos en que se pidió.

#### Scenario: Cronología de un set
- **WHEN** en el set 1 el local gana los 5 primeros puntos y el visitante los 4 siguientes
- **THEN** la fila del local empieza con 1, 2, 3, 4 y 5, y la del visitante, vacía en esas columnas, sigue con 1, 2, 3 y 4

#### Scenario: Tiempo muerto
- **WHEN** el visitante pide un tiempo muerto con 14-11 en el set 1
- **THEN** en la fila del visitante hay un reloj entre el punto que llevó al 14-11 y el siguiente

### Requirement: Set deslizante
Cuando la cronología de un set no quepa en la pantalla, MUST poder desplazarse en horizontal con el dedo dejando a la vista los tanteos finales del set, y MUST comportarse igual con el móvil en horizontal y en vertical.

#### Scenario: Ver el final de un set
- **WHEN** en un móvil en horizontal se desliza hacia la izquierda la cronología del set 1
- **THEN** aparecen los últimos puntos del set y los recuadros con el tanteo final siguen a la vista

#### Scenario: Móvil en vertical
- **WHEN** se mira «Estadísticas» con el móvil en vertical
- **THEN** caben menos puntos, y cada set se desliza igual que en horizontal

### Requirement: Compartir el resultado
«Compartir», en la ventana de fin de partido y en «Estadísticas», MUST ofrecer «Compartir imagen» con icono de cámara, «Compartir PDF» y «Compartir historial». La imagen y el PDF MUST generarse en el dispositivo solo al pedirlos, MUST llevar al pie el símbolo de Rotamos y «Marcador · Rotamos» y MUST NOT enviarse a ningún servidor. «Compartir historial» MUST compartir el enlace del partido, que abre su ventana de fin de partido.

#### Scenario: Imagen
- **WHEN** se elige «Compartir imagen»
- **THEN** se abre el menú de compartir del sistema con una imagen con la fecha, la duración, el resultado y la cronología de todos los sets, y al pie el símbolo de Rotamos y «Marcador · Rotamos»

#### Scenario: PDF
- **WHEN** se elige «Compartir PDF»
- **THEN** se comparte un PDF A4 con el título «Marcador · Rotamos», la fecha y la hora, el resultado, y por cada set su duración y su cronología en tablas que no se cortan

#### Scenario: Historial
- **WHEN** se elige «Compartir historial» y se abre el enlace en otro móvil
- **THEN** se ve la ventana de fin de partido del partido, con «Estadísticas»

#### Scenario: Sin compartir archivos
- **WHEN** el navegador no puede compartir archivos y se elige «Compartir PDF»
- **THEN** el PDF se descarga

#### Scenario: Sin código todavía
- **WHEN** el partido aún no ha llegado a la nube
- **THEN** «Compartir historial» aparece deshabilitado, y la imagen y el PDF se pueden compartir
