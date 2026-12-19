# Spec Delta

## MODIFIED Requirements

### Requirement: Marcador al terminar el partido
Desde el evento con el que termina el partido (el que da los sets necesarios o, si se juegan todos, el que gana el último) y hasta que el marcador desaparece, el sistema MUST mostrar los sets ganados de ambos equipos, incluido el último. Si la opción de sets anteriores está activada, el resultado del último set MUST pasar a verse como el de los demás y la puntuación actual MUST ocultarse. Los demás elementos MUST seguir visibles u ocultos según el diseño.

#### Scenario: Último punto
- **WHEN** en un partido al mejor de 5, con 2-1 en sets, el equipo A gana el 4.º por 25-18
- **THEN** desde ese punto el marcador muestra 3 y 1 en sets, sin esperar a que se registre el final del set

#### Scenario: Con sets anteriores
- **WHEN** termina el partido con la opción de sets anteriores activada
- **THEN** se ven los resultados de todos los sets con el mismo formato, el último incluido, y no se ve la puntuación en grande

#### Scenario: Sin sets anteriores
- **WHEN** termina el partido con esa opción desactivada
- **THEN** no se muestra ningún resultado anterior y la puntuación actual sigue según el diseño

#### Scenario: Set que no decide el partido
- **WHEN** un equipo gana un set y aún no ha ganado el partido
- **THEN** el marcador no cambia más que como hasta ahora

#### Scenario: Todos los sets, ganador decidido
- **WHEN** al mejor de 3 con todos los sets el equipo A gana el set 2 tras ganar el 1
- **THEN** el marcador no cambia más que como en cualquier set ganado, sin letrero de fin del partido, y el set 3 se muestra como los demás

#### Scenario: Todos los sets, último set
- **WHEN** al mejor de 3 con todos los sets se gana el set 3
- **THEN** desde ese punto se muestra el marcador de partido terminado con el letrero de fin del partido

#### Scenario: El marcador crece
- **WHEN** los sets estaban ocultos y el marcador está junto al borde derecho
- **THEN** al aparecer, su borde derecho no se mueve y sus letras conservan el tamaño

#### Scenario: Corrección
- **WHEN** se corrige el marcador y el partido deja de estar ganado
- **THEN** desde la corrección vuelve a verse según el diseño, con la puntuación en su sitio y sin letrero
