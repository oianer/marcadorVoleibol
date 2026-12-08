# Spec Delta

## MODIFIED Requirements

### Requirement: Datos del equipo
El sistema MUST permitir configurar en cada equipo el nombre, la abreviatura, un nombre corto opcional para el marcador y los colores principal, secundario y de texto.

#### Scenario: Con nombre corto
- **WHEN** el equipo tiene nombre corto y el diseño pide el nombre corto
- **THEN** el marcador muestra el nombre corto

#### Scenario: Sin nombre corto
- **WHEN** el equipo no tiene nombre corto y el diseño pide el nombre corto
- **THEN** el marcador muestra el nombre completo, en cualquier formato
