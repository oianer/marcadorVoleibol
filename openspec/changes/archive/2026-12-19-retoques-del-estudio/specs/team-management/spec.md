# Spec Delta

## MODIFIED Requirements

### Requirement: Datos del equipo
El sistema MUST permitir configurar en cada equipo el nombre, la abreviatura, un nombre corto opcional para el marcador de 3 caracteres como máximo y los colores principal, secundario y de texto. La etiqueta del nombre corto MUST ser «Nombre corto para marcador (opc.)» y su campo MUST ir en la misma línea. Los campos «Nombre» y «Abreviatura» MUST tener el mismo ancho.

#### Scenario: Con nombre corto
- **WHEN** el equipo tiene nombre corto y el diseño pide el nombre corto
- **THEN** el marcador muestra el nombre corto

#### Scenario: Sin nombre corto
- **WHEN** el equipo no tiene nombre corto y el diseño pide el nombre corto
- **THEN** el marcador muestra el nombre completo, en cualquier formato

#### Scenario: Más de 3 caracteres
- **WHEN** se intenta escribir «GAZT» como nombre corto
- **THEN** el campo se queda en «GAZ»

#### Scenario: Nombre corto anterior más largo
- **WHEN** se abre un proyecto con el nombre corto «Gazte»
- **THEN** se conserva y se muestra en el marcador hasta que se edite

#### Scenario: Mismo ancho
- **WHEN** se abre «Equipos»
- **THEN** los campos de «Nombre» y «Abreviatura» empiezan y terminan a la misma altura horizontal
