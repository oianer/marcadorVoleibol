# Spec Delta

## ADDED Requirements

### Requirement: Seguir un partido con todos los sets
«Seguir» MUST mostrar, en un partido con todos los sets que ya tiene ganador, el ganador y cuántos sets quedan, sin darlo por terminado hasta que se cierre el último. «Partidos anteriores» MUST mostrarlo como partido a medias hasta entonces.

#### Scenario: Ganador con un set por jugar
- **WHEN** se sigue un partido al mejor de 3 con todos los sets que va 2-0 y se juega el set 3
- **THEN** se ven los puntos del set 3 y «Ganador: Ibaiondo · queda 1 set»

#### Scenario: Fin
- **WHEN** quien anota cierra el set 3
- **THEN** quien sigue ve el partido terminado con el resultado final, por ejemplo 2-1, y los resultados de cada set

#### Scenario: Partidos anteriores
- **WHEN** el partido va 2-0 con el set 3 por jugar
- **THEN** en «Partidos anteriores» sigue mostrando «Continuar»

#### Scenario: Web antigua en caché
- **WHEN** alguien sigue el partido con una versión de la web anterior a este cambio
- **THEN** al recargar recibe la versión nueva y lo ve correctamente
