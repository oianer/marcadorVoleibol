# Spec Delta

## MODIFIED Requirements

### Requirement: Validar el paquete
Antes de generar, el programa MUST comprobar que los datos que recibe del proyecto abierto están completos, son aptos para vídeo y corresponden a ese proyecto.

#### Scenario: No válido
- **WHEN** los datos están dañados o incompletos
- **THEN** se explica el problema y no se inicia

#### Scenario: Incompleto
- **WHEN** el proyecto no es apto para vídeo
- **THEN** se explica qué hay que completar
