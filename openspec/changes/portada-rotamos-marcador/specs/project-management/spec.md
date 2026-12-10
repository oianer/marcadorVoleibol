# Spec Delta

## MODIFIED Requirements

### Requirement: Lista de proyectos
Al pulsar «Abrir proyecto existente», el sistema MUST mostrar los proyectos guardados, del más reciente al más antiguo, y permitir abrirlos, duplicarlos, exportarlos y eliminarlos.

#### Scenario: Sin proyectos
- **WHEN** no hay ningún proyecto
- **THEN** se ofrece crear uno o importarlo

### Requirement: Navegación
El sistema MUST dar acceso directo a inicio, partido, equipos, sets, marcador, cronología, diseño con vista previa y vídeo, e indicar el proyecto y la sección actuales. Al inicio se vuelve pulsando el nombre de la aplicación.

#### Scenario: Cambiar de sección
- **WHEN** el usuario pasa de la cronología al diseño de un proyecto
- **THEN** ve el diseño de ese proyecto y se indica la sección actual
