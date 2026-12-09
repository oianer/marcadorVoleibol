# Spec Delta

## MODIFIED Requirements

### Requirement: Vista previa
El sistema MUST mostrar una vista previa con datos del proyecto, actualizada al instante con cada cambio, a 1280x720, 1920x1080 y 3840x2160, o sobre un fotograma del vídeo del proyecto, con sus proporciones.

#### Scenario: Cambiar una propiedad
- **WHEN** el usuario cambia un color
- **THEN** la vista previa lo refleja de inmediato

#### Scenario: Momento del partido
- **WHEN** el usuario elige un evento de la cronología
- **THEN** la vista previa muestra el marcador de ese momento

#### Scenario: Sobre el vídeo
- **WHEN** el proyecto tiene vídeo y el usuario entra en el diseñador
- **THEN** el marcador se ve, y se puede arrastrar, sobre el fotograma en que estaba
