# Spec Delta

## ADDED Requirements

### Requirement: Todos los sets al anotar
Al crear un partido al mejor de 3 o de 5 para anotar, y en sus ajustes, MUST poder marcarse «Jugar todos los sets», con las mismas condiciones para cambiarlo a mitad que en las reglas del partido.

#### Scenario: Crear un torneo a tres sets
- **WHEN** se crea un partido al mejor de 3 con «Jugar todos los sets»
- **THEN** empieza el set 1 con 0-0 y el partido seguirá hasta cerrar el set 3

#### Scenario: Amistoso
- **WHEN** se elige «Amistoso» al crear el partido
- **THEN** no se ofrece «Jugar todos los sets»

#### Scenario: Desactivar en los ajustes con ganador
- **WHEN** en los ajustes se intenta desactivar la opción con un equipo que ya ha ganado los sets necesarios
- **THEN** no se puede y se explica que el partido ya tiene ganador

### Requirement: Set que da el ganador con sets por jugar
Con todos los sets, al ganar un equipo el set que le da el partido, la pregunta «¿Cerrar set?» MUST decir que gana el set y el partido. Al confirmarla MUST arrancar el descanso y ofrecerse el siguiente set, como en cualquier otro, y la pantalla MUST mostrar «Ganador: <equipo> · quedan N sets» hasta el final. El partido MUST terminar, con su ventana de fin, al cerrar el último set.

#### Scenario: Segundo set ganado
- **WHEN** al mejor de 3 con todos los sets «Ibaiondo» llega a 25-20 en el set 2 tras ganar el 1
- **THEN** se pregunta «¿Cerrar set?» con «Ibaiondo gana el set 25-20 y el partido.»

#### Scenario: Confirmar
- **WHEN** se responde «Sí»
- **THEN** aparece la cuenta atrás, el set 3 a 0-0 y la línea «Ganador: Ibaiondo · queda 1 set»

#### Scenario: Último set
- **WHEN** se cierra el set 3
- **THEN** no hay cuenta atrás, el partido queda terminado y se muestra la ventana de fin con 3-0 o 2-1

#### Scenario: Deshacer el cierre del set que da el ganador
- **WHEN** tras cerrar ese set se deshace
- **THEN** desaparece la línea del ganador y el set vuelve a estar ganado sin cerrar
