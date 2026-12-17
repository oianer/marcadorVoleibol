# Spec Delta

## MODIFIED Requirements

### Requirement: Navegación
El sistema MUST dar acceso directo a inicio, partido, equipos, marcador, cronología, diseño con vista previa, patrocinadores y vídeo, e indicar el proyecto y la sección actuales. Al inicio se vuelve pulsando el nombre de la aplicación. No hay sección de sets: una dirección guardada de la antigua MUST llevar a «Partido».

#### Scenario: Cambiar de sección
- **WHEN** el usuario pasa de la cronología al diseño de un proyecto
- **THEN** ve el diseño de ese proyecto y se indica la sección actual

#### Scenario: Dirección antigua de «Sets»
- **WHEN** se abre `#/proyecto/<id>/sets`
- **THEN** se ve «Partido» de ese proyecto
