# Spec Delta

## ADDED Requirements

### Requirement: Plantilla y Restablecer en una línea
En el recuadro «Portada», «Plantilla» y «Restablecer» MUST ir en la misma fila, el botón a continuación del desplegable, sin una raya que los separe. El desplegable de «Plantilla» MUST mostrar un borde del color de acento, como los campos de texto, y se MUST NOT dar ese borde a otros desplegables.

#### Scenario: Una sola línea
- **WHEN** se abre el recuadro «Portada» con espacio suficiente
- **THEN** «Plantilla», su desplegable y «Restablecer» están en la misma línea y no hay raya entre ellos

#### Scenario: Sin espacio
- **WHEN** el ancho no basta para los tres
- **THEN** «Restablecer» pasa a la línea siguiente sin raya intermedia

#### Scenario: Borde del desplegable
- **WHEN** se mira el desplegable de «Plantilla»
- **THEN** tiene un borde de color de acento que muestra su tamaño, y el de «Fondo» no lo tiene

#### Scenario: Restablecer
- **WHEN** se pulsa «Restablecer»
- **THEN** la portada vuelve al estado de la plantilla elegida, como hasta ahora
