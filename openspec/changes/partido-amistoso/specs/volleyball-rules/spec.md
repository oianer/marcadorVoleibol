# Spec Delta

## MODIFIED Requirements

### Requirement: Formato de partido
El sistema MUST admitir partidos al mejor de 3 y al mejor de 5 sets, en los que gana quien alcanza 2 o 3 sets respectivamente, y partidos amistosos, sin número de sets fijo, que terminan cuando la persona lo indica.

#### Scenario: Mejor de 3
- **WHEN** un equipo gana su segundo set al mejor de 3
- **THEN** el partido figura como terminado y no se ofrece otro set

#### Scenario: Mejor de 5
- **WHEN** un equipo gana su segundo set al mejor de 5
- **THEN** el partido continúa

#### Scenario: Amistoso
- **WHEN** un equipo gana su tercer set en un amistoso
- **THEN** el partido continúa hasta que se indique que ha terminado

### Requirement: Reglas de cada set
El sistema MUST permitir configurar en cada set el objetivo de puntos y la diferencia mínima, con 25 y 2 por defecto, y objetivo 15 en el decisivo (tercero al mejor de 3, quinto al mejor de 5). En un amistoso no hay set decisivo: MUST aplicarse a todos los sets una misma regla, 25 y 2 por defecto.

#### Scenario: Set decisivo
- **WHEN** se inicia el quinto set al mejor de 5
- **THEN** se proponen objetivo 15 y diferencia 2, modificables en los sets del proyecto

#### Scenario: Quinto set de un amistoso
- **WHEN** se inicia el quinto set de un amistoso sin otras reglas
- **THEN** se propone objetivo 25 y diferencia 2

#### Scenario: Reglas personalizadas
- **WHEN** un set tiene objetivo 21 y diferencia 1 y el marcador llega a 21-20
- **THEN** el set está ganado

#### Scenario: Valores no válidos
- **WHEN** se indica un objetivo o una diferencia menor que 1
- **THEN** se rechaza y se explica

## ADDED Requirements

### Requirement: Cerrar un set de un amistoso en cualquier momento
En un amistoso, el sistema MUST permitir cerrar el set en juego con cualquier marcador en el que se haya anotado al menos un punto, aunque nadie haya llegado al objetivo, por ejemplo porque se acaba el tiempo. Lo gana el equipo que va por delante; si está empatado, el set MUST cerrarse en empate, sin sumar a ningún equipo, y MUST contar como set jugado para numerar el siguiente. En los partidos al mejor de 3 o de 5 MUST seguir haciendo falta ganar el set.

#### Scenario: Set cortado
- **WHEN** en un amistoso se cierra el set con 18-15
- **THEN** el set lo gana el local, con 18-15, y suma un set

#### Scenario: Set empatado
- **WHEN** en un amistoso, en el set 2, se cierra el set con 20-20
- **THEN** el set queda 20-20 sin ganador, ningún equipo suma un set y el siguiente es el set 3

#### Scenario: Sin puntos
- **WHEN** en un amistoso el set va 0-0
- **THEN** no se puede cerrar

#### Scenario: Partido oficial
- **WHEN** al mejor de 5 el set va 18-15
- **THEN** no se puede cerrar

### Requirement: Fin de un amistoso
Un amistoso MUST terminar solo cuando la persona lo indica, entre dos sets. Tras indicarlo MUST NOT poder sumarse puntos ni empezar sets. Gana el partido quien tenga más sets ganados; con los mismos, también si todos los sets acabaron empatados, MUST terminar en empate. Deshacer el fin MUST volver al descanso entre sets.

#### Scenario: Gana el local
- **WHEN** se indica el fin de un amistoso con 3-1 en sets
- **THEN** el partido está terminado y lo gana el local

#### Scenario: Empate
- **WHEN** se indica el fin de un amistoso con 2-2 en sets
- **THEN** el partido está terminado, en empate

#### Scenario: Con un set en juego
- **WHEN** hay un set en juego
- **THEN** no se puede indicar el fin del partido hasta cerrarlo

#### Scenario: Deshacer el fin
- **WHEN** se deshace el fin de un amistoso
- **THEN** se vuelve al descanso y se puede empezar otro set
