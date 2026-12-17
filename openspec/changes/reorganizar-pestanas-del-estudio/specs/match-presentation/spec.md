# Spec Delta

## ADDED Requirements

### Requirement: Portada y alineación en «Diseño»
La portada y la alineación MUST configurarse en «Diseño», porque son parte del diseño del vídeo: en la columna de la vista previa, debajo de la resolución y el momento, con sus interruptores, su colocación, sus duraciones, sus avisos y su vista previa, que funcionan como hasta ahora. «Partido» MUST NOT mostrarlas.

#### Scenario: Activar la portada
- **WHEN** en «Diseño» se activa «Portada en el vídeo» y se ponen 6 segundos
- **THEN** el vídeo empieza con 6 segundos de portada, como cuando se activaba en «Partido»

#### Scenario: «Partido»
- **WHEN** se abre «Partido»
- **THEN** solo se ven los datos del partido y el formato, sin portada ni alineación

#### Scenario: Datos de la portada
- **WHEN** en «Partido» se cambia la competición y se vuelve a «Diseño»
- **THEN** la vista previa de la portada muestra la nueva competición
