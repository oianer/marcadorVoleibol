# Spec Delta

## MODIFIED Requirements

### Requirement: Versión de esquema
Todo paquete MUST indicar su versión de esquema, que es la 3, y el sistema MUST migrar las anteriores al importar, igual que los proyectos ya guardados en el disco al abrirlos, sin perder datos.

#### Scenario: Versión futura
- **WHEN** se importa un paquete con versión superior a la conocida
- **THEN** se rechaza indicando que hace falta una aplicación más reciente

#### Scenario: Paquete de una versión anterior
- **WHEN** se importa un ZIP de la versión 1 o 2, como los de la web publicada
- **THEN** se conservan sus datos, sin presentación activada

#### Scenario: Proyecto ya guardado
- **WHEN** se abre un proyecto creado antes de este cambio
- **THEN** funciona sin que el usuario tenga que hacer nada
