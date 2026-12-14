# Spec Delta

## MODIFIED Requirements

### Requirement: Final de set
Cuando un equipo gana el set según las reglas, el sistema MUST preguntar «¿Cerrar set?» con quién lo gana, el resultado, «No» y «Sí», y MUST NOT cerrarlo sin confirmación; sin cerrar, MUST seguir ofreciendo «Cerrar set» y «Deshacer» y no sumar puntos. Al confirmarlo MUST arrancar el descanso, salvo en el set que decide el partido, y mostrar el siguiente a 0-0, con el saque en quien le toca; ese set MUST empezar al tocar un indicador de saque o anotar su primer punto.

#### Scenario: Set ganado
- **WHEN** el local, llamado «Ibaiondo», llega a 25-23
- **THEN** se abre «¿Cerrar set?» con «Ibaiondo gana el set 25-23.», «No» y «Sí»

#### Scenario: Confirmar
- **WHEN** se responde «Sí»
- **THEN** el set se suma al ganador, aparece la cuenta atrás desde 03:00 y debajo está el set siguiente a 0-0

#### Scenario: No confirmar
- **WHEN** se responde «No» o se cierra la pregunta con `Esc`
- **THEN** el set queda sin cerrar, con el botón «Cerrar set» y «Deshacer», y la pregunta no vuelve a salir sola

#### Scenario: Ganado otra vez
- **WHEN** se responde «No», se deshace el último punto y se vuelve a anotar
- **THEN** se pregunta de nuevo

#### Scenario: Pendiente al volver
- **WHEN** se abre o se recarga un partido con un set ganado y sin cerrar
- **THEN** se pregunta de nuevo

#### Scenario: Control en otro dispositivo
- **WHEN** otro dispositivo ha tomado el control del partido
- **THEN** no se pregunta nada

#### Scenario: Elegir saque entre sets
- **WHEN** tras cerrar el set 1 se toca el indicador apagado del local
- **THEN** empieza el set 2 con saque del local

#### Scenario: Primer punto sin elegir saque
- **WHEN** tras cerrar el set 1 se toca la zona de un equipo
- **THEN** empieza el set 2 con ese punto, y deshacerlo una vez vuelve al descanso

#### Scenario: Fin del partido
- **WHEN** se gana el set que decide el partido y se responde «Sí»
- **THEN** no hay cuenta atrás, el partido queda terminado, no se ofrecen más sets y se muestra su resumen

## ADDED Requirements

### Requirement: Resultado en sets con el color de cada equipo
El resultado en sets de la cabecera MUST mostrar los sets ganados de cada equipo en un recuadro de su color, con la cifra legible sobre él, y en el mismo orden que las tarjetas de los equipos. El recuadro MUST distinguirse del fondo con cualquier color de equipo, en claro y en oscuro. Los lectores de pantalla MUST seguir oyendo el nombre de cada equipo con sus sets.

#### Scenario: Colores
- **WHEN** el local es azul, el visitante rojo y van 2-1 en sets
- **THEN** la cabecera muestra un 2 en un recuadro azul y un 1 en un recuadro rojo

#### Scenario: Intercambiados
- **WHEN** con 2-1 se intercambian las posiciones
- **THEN** la cabecera muestra primero el 1 en rojo y después el 2 en azul

#### Scenario: Equipo blanco en claro
- **WHEN** un equipo es blanco y la pantalla está en claro
- **THEN** su recuadro se distingue del fondo y la cifra se ve en negro

### Requirement: Puntos centrados en la tarjeta
Al anotar, los puntos del set de cada equipo MUST quedar centrados en su tarjeta, en horizontal y en vertical, contando la tarjeta entera y no solo el hueco bajo el nombre, en vertical y en horizontal. MUST NOT pisar el nombre, el indicador de saque ni las marcas de tiempos muertos, y tocar bajo el nombre y el indicador MUST seguir sumando el punto.

#### Scenario: Centrados
- **WHEN** se anota en un móvil, en vertical o en horizontal
- **THEN** el centro de cada cifra coincide con el centro de su tarjeta

#### Scenario: Sin solaparse
- **WHEN** la pantalla mide 360 × 640 o 640 × 360 y un equipo tiene dos cifras
- **THEN** las cifras no tocan el nombre, el indicador de saque ni las marcas

### Requirement: Tarjeta de un equipo de color claro
Cuando el color de un equipo sea claro, de modo que el texto sobre él se lea mejor en negro que en blanco, todos los elementos de su tarjeta MUST mostrarse en tonos oscuros: nombre, puntos, marcas de tiempos muertos, indicador de saque y borde de quien saca. El indicador activo MUST distinguirse claramente del apagado. Sobre un color oscuro MUST seguir viéndose en tonos claros.

#### Scenario: Blanco y saca
- **WHEN** el local es blanco y saca
- **THEN** su tarjeta tiene el borde oscuro y la pastilla «Saque» rellena en oscuro con letra clara

#### Scenario: Blanco y no saca
- **WHEN** el local es blanco y saca el visitante
- **THEN** la pastilla del local está contorneada en oscuro y atenuada

#### Scenario: Amarillo
- **WHEN** un equipo es amarillo
- **THEN** sus elementos se muestran igual que los de un equipo blanco

#### Scenario: Color oscuro
- **WHEN** un equipo es azul oscuro y saca
- **THEN** su borde y su pastilla «Saque» se ven en blanco, como hasta ahora
