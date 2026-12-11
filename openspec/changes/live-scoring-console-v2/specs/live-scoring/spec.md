# Spec Delta

## MODIFIED Requirements

### Requirement: Pantalla de anotar
El sistema MUST mostrar una zona grande por equipo con su nombre, color y puntos, y además los sets ganados, los tiempos muertos pedidos en el set y qué equipo saca, sin desplazarse, tanto con el móvil en vertical como en horizontal. Cada equipo MUST tener su zona y, debajo, su botón de tiempo muerto.

#### Scenario: Consultar
- **WHEN** el set 2 va 14-12, los sets 1-0, el local ha pedido un tiempo muerto y saca el local
- **THEN** la pantalla muestra todo ello sin desplazarse

#### Scenario: Móvil en vertical
- **WHEN** el móvil está en vertical
- **THEN** las zonas de los equipos están una encima de otra, con el icono de intercambiar entre ambas, y «Deshacer» y «Rehacer» debajo

#### Scenario: Móvil en horizontal
- **WHEN** el móvil está en horizontal
- **THEN** los equipos ocupan toda la altura a izquierda y derecha; en una columna central están el set en curso, el icono de intercambiar, «Deshacer» y «Rehacer»; arriba, una franja fina con volver, el tema, el resultado en sets, los ajustes y compartir; todo se puede pulsar sin desplazarse

#### Scenario: Cabecera
- **WHEN** se está anotando el set 2 con los sets 1-0, en vertical
- **THEN** arriba están «Volver», en el centro el resultado del partido en sets, destacado, y «Compartir» con su icono; debajo, a la izquierda bajo «Volver», el botón del tema; en el centro «En curso: Set 2», y a la derecha bajo «Compartir», el icono de ajustes

#### Scenario: Marcas del equipo
- **WHEN** un equipo ha pedido un tiempo muerto de dos
- **THEN** su zona muestra un icono de reloj seguido de dos marcas, una de ellas rellena, sin el texto «T. M.»

#### Scenario: Pantalla de ordenador
- **WHEN** se anota en una ventana ancha y alta
- **THEN** la pantalla queda centrada, con zonas de tamaño contenido en lugar de llenar la ventana

#### Scenario: Botones de acción
- **WHEN** se está anotando
- **THEN** «Deshacer», en rojo y con su icono, y «Rehacer», en verde y con su icono, están uno al lado del otro con el mismo tamaño

### Requirement: Saque
El sistema MUST deducir el saque según las reglas y MUST mostrar en la zona de cada equipo un indicador de saque, una pastilla con un balón y la palabra «Saque», activo en el equipo que saca y apagado en el otro. Tocar el indicador apagado MUST pasar el saque a ese equipo, en cualquier momento del set.

#### Scenario: Gana el que recibe
- **WHEN** saca el local y el punto es del visitante
- **THEN** pasa a sacar el visitante y su indicador se activa

#### Scenario: Corregir
- **WHEN** saca el local y se toca el indicador apagado del visitante
- **THEN** se registra el cambio de saque, el indicador del visitante se activa y los siguientes puntos parten de él

#### Scenario: Indicador activo
- **WHEN** se toca el indicador del equipo que ya saca
- **THEN** no cambia nada y no se suma ningún punto

### Requirement: Cuentas atrás
El sistema MUST mostrar una cuenta atrás de 30 segundos al registrar un tiempo muerto y otra de 3 minutos, delante de la pantalla, al cerrar un set que no decide el partido. Son informativas: MUST NOT guardarse ni pasar al proyecto de escritorio.

#### Scenario: Tiempo muerto
- **WHEN** el local, llamado «Ibaiondo», pide un tiempo muerto
- **THEN** su botón dice «Tiempo muerto · Ibaiondo · 00:30» y cuenta hasta que llega a cero o se anota un punto

#### Scenario: Descanso entre sets
- **WHEN** se cierra el set 1
- **THEN** aparece una cuenta atrás desde 03:00, que se puede cerrar

#### Scenario: Recargar durante una cuenta atrás
- **WHEN** se recarga la página 10 segundos después de pedir un tiempo muerto
- **THEN** la cuenta sigue en 00:20

### Requirement: Deshacer
El sistema MUST permitir deshacer el último evento registrado, repetidamente. «Deshacer» MUST estar habilitado mientras quede algo que deshacer, aunque antes se haya deshecho algo.

#### Scenario: Toque equivocado
- **WHEN** se suma por error un punto al local y se deshace
- **THEN** el marcador y el saque vuelven a como estaban

#### Scenario: Deshacer varias veces
- **WHEN** se deshace un punto y quedan más eventos en el partido
- **THEN** «Deshacer» sigue habilitado para deshacer el anterior

### Requirement: Final de set
Cuando un equipo gana el set según las reglas, el sistema MUST ofrecer cerrarlo, MUST NOT cerrarlo sin confirmación y, al confirmarlo, MUST mostrar el siguiente a 0-0, con el indicador de saque activo en el equipo al que le toca por turno. El set siguiente MUST empezar al tocar un indicador de saque o al anotar su primer punto.

#### Scenario: Set ganado
- **WHEN** el local llega a 25-23
- **THEN** se ofrece cerrar el set; si se confirma, se suma a sus sets y se muestra el siguiente

#### Scenario: Elegir saque entre sets
- **WHEN** tras cerrar el set 1 se toca el indicador apagado del local
- **THEN** empieza el set 2 con saque del local

#### Scenario: Primer punto sin elegir saque
- **WHEN** tras cerrar el set 1 se toca la zona de un equipo
- **THEN** empieza el set 2 con ese punto, y deshacerlo una vez vuelve al descanso

#### Scenario: No confirmar
- **WHEN** se rechaza cerrar el set
- **THEN** se puede deshacer el punto o seguir anotando

#### Scenario: Fin del partido
- **WHEN** se cierra el set que decide el partido
- **THEN** el partido queda terminado, no se ofrecen más sets y se muestra su resumen

### Requirement: Anotar sin conexión
El sistema MUST registrar cada evento al instante en el propio móvil, sin esperar a la red, y conservarlo aunque se cierre o se recargue la página. Sin conexión MUST indicarlo con un aviso breve, sin más explicaciones.

#### Scenario: Sin cobertura
- **WHEN** no hay conexión y se suman tres puntos
- **THEN** el marcador avanza al instante y se muestra «Sin conexión»

#### Scenario: Recargar
- **WHEN** se recarga la página con eventos sin enviar
- **THEN** el partido sigue igual y los eventos siguen pendientes de enviar

## ADDED Requirements

### Requirement: Rehacer
El sistema MUST permitir rehacer, uno a uno y en orden, los eventos deshechos, con su hora real original. «Rehacer» MUST estar habilitado solo si lo último que se ha hecho es deshacer; registrar cualquier evento nuevo o cambiar las reglas MUST descartar lo que quedaba por rehacer.

#### Scenario: Recién anotado
- **WHEN** se suma un punto
- **THEN** «Deshacer» está habilitado y «Rehacer» no

#### Scenario: Rehacer un punto
- **WHEN** a las 18:32:05 se suma un punto al local, se deshace y se rehace
- **THEN** el marcador vuelve a incluir el punto, registrado a las 18:32:05, y «Rehacer» queda deshabilitado

#### Scenario: Varios pasos
- **WHEN** se deshacen tres eventos y se rehacen dos
- **THEN** el partido queda con el primero de los tres deshecho y «Deshacer» y «Rehacer» habilitados

#### Scenario: Nuevo evento tras deshacer
- **WHEN** se deshace un punto del local y se suma uno al visitante
- **THEN** «Rehacer» queda deshabilitado y el punto deshecho ya no se puede recuperar

#### Scenario: Recargar
- **WHEN** se recarga la página tras deshacer un punto
- **THEN** «Rehacer» sigue habilitado y lo recupera

### Requirement: Intercambiar posiciones
El sistema MUST mostrar entre las zonas de los equipos un icono de flechas arriba y abajo que intercambia su posición en la pantalla. El intercambio MUST afectar solo a cómo se ve en ese dispositivo: MUST NOT cambiar qué equipo es local ni lo que ven quienes siguen el partido.

#### Scenario: Cambio de campo
- **WHEN** el local está arriba y se toca el icono de intercambiar
- **THEN** el visitante pasa arriba con sus puntos, marcas, saque y tiempo muerto, y los puntos se siguen sumando a cada equipo como antes

#### Scenario: Se recuerda
- **WHEN** se intercambian los equipos y se recarga la página
- **THEN** siguen intercambiados

### Requirement: Editar equipos
Tocar el nombre de un equipo MUST permitir cambiarlo sin sumarle un punto. Un nombre vacío MUST volver a «Local» o «Visitante», según el equipo.

#### Scenario: Cambiar el nombre
- **WHEN** se toca «Local», se escribe «Ibaiondo» y se acepta
- **THEN** la zona, los avisos y el resumen dicen «Ibaiondo» y el marcador no cambia

#### Scenario: Borrar el nombre
- **WHEN** se borra el nombre del visitante y se acepta
- **THEN** el equipo pasa a llamarse «Visitante»

### Requirement: Ajustes del partido
Un icono de ruedecita MUST abrir los ajustes del partido: nombre y color de cada equipo, si se juega al mejor de 3 o de 5 y, para cada set, los puntos, la diferencia mínima para ganarlo y los tiempos muertos por equipo. Se MUST poder cambiar en cualquier momento del partido. Los cambios de reglas MUST aplicarse al set en curso y a los siguientes, y MUST NOT cambiar los sets ya cerrados.

#### Scenario: Valores actuales
- **WHEN** se abren los ajustes de un partido al mejor de 5 recién creado
- **THEN** los sets 1 a 4 están a 25 puntos y el 5 a 15, con 2 de diferencia y 2 tiempos muertos

#### Scenario: Cambiar el set en curso
- **WHEN** el set 2 va 20-18 y se pone a 21 puntos
- **THEN** el set sigue en 20-18 con la nueva meta, y al llegar a 21-18 se ofrece cerrarlo

#### Scenario: Meta ya superada
- **WHEN** el set va 22-18, con 21-17 antes del último punto, y se pone a 21 puntos
- **THEN** se pregunta si se mantiene el 22-18 anotado o se corrige a 21-17, el marcador en que se habría ganado con la meta nueva, y después se ofrece cerrar el set, como si se acabara de ganar

#### Scenario: Mantener lo anotado
- **WHEN** en esa pregunta se elige mantener el 22-18
- **THEN** el set queda en 22-18 con una corrección de marcador, que «Deshacer» puede quitar

#### Scenario: Corregir a la meta nueva
- **WHEN** en esa pregunta se elige corregir
- **THEN** el set queda en 21-17 y se quita lo anotado después de ese punto

#### Scenario: Sets cerrados
- **WHEN** el set 1 está cerrado y se abren los ajustes
- **THEN** sus reglas se ven pero no se pueden cambiar

#### Scenario: Formato imposible
- **WHEN** un partido al mejor de 5 va 2-0 en sets
- **THEN** no se puede pasar al mejor de 3, porque ya estaría decidido; con 1-1 sí se puede

#### Scenario: Colores
- **WHEN** se cambia el color del visitante
- **THEN** su zona toma el nuevo color, con texto legible sobre él

### Requirement: Resumen del partido
Al terminar el partido, el sistema MUST mostrar el ganador, el resultado en sets y el resultado de cada set, y MUST seguir permitiendo deshacer, compartir y volver.

#### Scenario: Partido terminado
- **WHEN** el local gana 3-1 con 25-20, 23-25, 25-18 y 25-22
- **THEN** se ve «Ibaiondo gana 3-1» y una fila por set con sus puntos, destacando el ganador de cada uno

#### Scenario: Reabrir
- **WHEN** en el resumen se toca «Deshacer»
- **THEN** se deshace el cierre del último set y se vuelve a la pantalla de anotar
