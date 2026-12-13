# Spec Delta

## ADDED Requirements

### Requirement: Fin de un amistoso en el marcador
En un amistoso, el marcador de partido terminado y el letrero «FIN DEL PARTIDO» MUST mostrarse desde el evento «Fin del partido», no desde el último punto. Con empate, el letrero MUST usar los colores generales del diseño. Un set cerrado en empate MUST verse en los resultados de los sets anteriores sin ganador resaltado.

#### Scenario: Fin indicado
- **WHEN** en un amistoso el último set se cierra en 12:40 y el fin del partido se registra en 12:40
- **THEN** desde 12:40 se ven los sets ganados de los dos equipos y el letrero

#### Scenario: Set cerrado sin fin
- **WHEN** en un amistoso se cierra un set y se contesta «No»
- **THEN** el marcador cambia solo como al terminar cualquier set y no aparece el letrero

#### Scenario: Set empatado en los resultados
- **WHEN** con la opción de sets anteriores activada, un set se cerró 20-20
- **THEN** su resultado se ve como 20-20, con los dos números atenuados por igual y sin recuadro de ganador

#### Scenario: Empate
- **WHEN** el amistoso termina 2-2
- **THEN** el letrero aparece con los colores generales del diseño
