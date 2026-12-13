# Spec Delta

## ADDED Requirements

### Requirement: Seguir un amistoso
«Seguir» MUST mostrar un amistoso como los demás partidos, sin indicar a cuántos sets se juega, y su final cuando la persona que anota lo indica, con «Empate» si los sets están igualados.

#### Scenario: Amistoso en juego
- **WHEN** se sigue un amistoso en el cuarto set
- **THEN** se ven los puntos, los sets ganados y el número de set, sin «al mejor de»

#### Scenario: Amistoso empatado
- **WHEN** quien anota termina el amistoso con 2-2
- **THEN** quien sigue ve el partido terminado con «Empate»
