# Spec Delta

## MODIFIED Requirements

### Requirement: Formato de partido
El sistema MUST admitir partidos al mejor de 3 y al mejor de 5 sets, en los que gana quien alcanza 2 o 3 sets respectivamente, y partidos amistosos, sin número de sets fijo, que terminan cuando la persona lo indica. Los partidos al mejor de 3 y de 5 MUST poder jugarse con todos los sets, y entonces terminan al cerrarse el último aunque ya haya ganador.

#### Scenario: Mejor de 3
- **WHEN** un equipo gana su segundo set al mejor de 3 sin jugar todos los sets
- **THEN** el partido figura como terminado y no se ofrece otro set

#### Scenario: Mejor de 5
- **WHEN** un equipo gana su segundo set al mejor de 5
- **THEN** el partido continúa

#### Scenario: Amistoso
- **WHEN** un equipo gana su tercer set en un amistoso
- **THEN** el partido continúa hasta que se indique que ha terminado

#### Scenario: Mejor de 3 con todos los sets
- **WHEN** un equipo gana su segundo set al mejor de 3 con todos los sets
- **THEN** figura como ganador del partido, el partido no termina y se ofrece el set 3

## ADDED Requirements

### Requirement: Jugar todos los sets
El sistema MUST permitir indicar en los partidos al mejor de 3 y de 5 que se juegan todos los sets, desactivado por defecto. MUST NOT ofrecerse en los amistosos. Las reglas de cada set MUST seguir siendo las del formato, con el último set propuesto a 15.

#### Scenario: Por defecto
- **WHEN** se crea un proyecto o un partido para anotar al mejor de 3
- **THEN** la opción está desactivada y el partido termina al ganar dos sets, como hasta ahora

#### Scenario: Amistoso
- **WHEN** el formato es amistoso
- **THEN** la opción no se ofrece

#### Scenario: Pasar a amistoso
- **WHEN** un partido al mejor de 3 con todos los sets pasa a amistoso
- **THEN** deja de tener la opción, y al volver al mejor de 3 está desactivada

#### Scenario: Último set
- **WHEN** se inicia el tercer set al mejor de 3 con todos los sets y uno de los equipos ya ha ganado dos
- **THEN** se propone objetivo 15 y diferencia 2, modificables

### Requirement: Ganador sin fin del partido
Con todos los sets, cuando un equipo gana los sets necesarios para llevarse el partido MUST figurar como ganador, pero el partido MUST NOT terminar hasta que se cierre el último set. Tras cerrar el último, el partido termina; el resultado cuenta todos los sets jugados y el ganador sigue siendo el que llegó antes a la mayoría.

#### Scenario: 3-0
- **WHEN** al mejor de 3 con todos los sets el local gana los tres sets
- **THEN** el partido termina al cerrar el tercero, con 3-0 a favor del local

#### Scenario: Gana el tercero el otro equipo
- **WHEN** al mejor de 3 con todos los sets el local gana los dos primeros y el visitante el tercero
- **THEN** el partido termina 2-1 y lo gana el local

#### Scenario: Al mejor de 5
- **WHEN** al mejor de 5 con todos los sets el visitante gana los tres primeros
- **THEN** figura como ganador y se juegan el 4.º y el 5.º

#### Scenario: Corrección que quita la mayoría
- **WHEN** se corrige el marcador de un set cerrado y el equipo deja de tener los sets necesarios
- **THEN** deja de figurar como ganador

### Requirement: Cambiar la opción con el partido empezado
Activar la opción MUST poderse mientras el partido no haya terminado. Desactivarla MUST poderse solo mientras ningún equipo haya ganado los sets necesarios; si no, MUST rechazarse y explicarse.

#### Scenario: Activar a mitad
- **WHEN** al mejor de 3 va 1-0 en sets y se activa la opción
- **THEN** el partido seguirá hasta el set 3 aunque alguien gane el 2.º

#### Scenario: Desactivar con ganador
- **WHEN** al mejor de 3 con todos los sets el local ya ha ganado dos sets
- **THEN** no se puede desactivar la opción y se explica que el partido ya tiene ganador

#### Scenario: Partido terminado
- **WHEN** el partido al mejor de 3 sin la opción ya ha terminado 2-0
- **THEN** no se puede activar; hay que deshacer el fin del último set primero

### Requirement: Estado inicial con todos los sets
Con todos los sets, el estado inicial MUST admitir empezar en cualquier set del formato con sets ganados que sumen uno menos que el número de set, aunque uno de los equipos ya tenga los necesarios.

#### Scenario: Vídeo del tercer set
- **WHEN** al mejor de 3 con todos los sets se indica set 3 con 2-0 en sets
- **THEN** se acepta, el local figura como ganador y el partido termina al cerrar el set 3

#### Scenario: Sin la opción
- **WHEN** al mejor de 3 sin la opción se indica set 3 con 2-0 en sets
- **THEN** se rechaza porque el partido ya estaría terminado

### Requirement: Opción en la pantalla de sets
En el estudio, la pantalla «Sets» MUST mostrar la casilla «Jugar todos los sets» junto a las reglas en los partidos al mejor de 3 y de 5, y el texto de las reglas oficiales MUST decir que se juegan todos cuando esté marcada.

#### Scenario: Marcar
- **WHEN** en un partido al mejor de 3 se marca «Jugar todos los sets»
- **THEN** el texto de las reglas dice que se juegan los 3 sets aunque uno ya esté ganado

### Requirement: Versión del paquete con todos los sets
Un proyecto con todos los sets MUST exportarse con la versión siguiente libre del paquete, y sin la opción, con la misma que llevaría sin este cambio.

#### Scenario: Con la opción
- **WHEN** se exporta un partido al mejor de 3 con todos los sets
- **THEN** una versión anterior de la aplicación lo rechaza indicando que hace falta una más reciente

#### Scenario: Sin la opción
- **WHEN** se exporta un partido al mejor de 5 sin la opción
- **THEN** el paquete lleva la versión 3, como hasta ahora
