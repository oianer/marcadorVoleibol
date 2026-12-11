# Spec Delta

## ADDED Requirements

### Requirement: Historial del partido
Con el partido terminado, el enlace para seguirlo MUST abrir la ventana de fin de partido, con «Estadísticas» y «Compartir» como al anotar, mientras el partido siga en la nube. Las estadísticas MUST obtenerse del registro que ya se publica con el código de lectura, sin publicar datos nuevos.

#### Scenario: Enlace pasado durante el partido
- **WHEN** una familia abre al día siguiente el enlace que recibió para seguir el partido
- **THEN** ve la ventana de fin de partido y puede abrir «Estadísticas»

#### Scenario: Partido en juego
- **WHEN** se abre el enlace con el partido aún en juego
- **THEN** se sigue el partido como hasta ahora, y al terminar aparece la ventana de fin de partido

#### Scenario: Partido eliminado o caducado
- **WHEN** se abre el enlace de un partido que ya no está en la nube
- **THEN** se indica que el partido ya no está disponible

### Requirement: Eliminar de la nube
El dispositivo que tiene el control de un partido MUST poder borrarlo de la nube; un enlace de edición incorrecto MUST rechazarse sin revelar si el partido existe.

#### Scenario: Eliminar
- **WHEN** quien anota elimina un partido con conexión
- **THEN** su código y su enlace dejan de dar acceso al partido

#### Scenario: Sin el control
- **WHEN** un dispositivo que ha perdido el control intenta borrarlo de la nube
- **THEN** se rechaza y el partido sigue en la nube
