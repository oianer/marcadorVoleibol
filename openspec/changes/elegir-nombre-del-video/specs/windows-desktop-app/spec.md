# Spec Delta

## ADDED Requirements

### Requirement: Nombre del vídeo
La aplicación MUST permitir elegir el nombre del MP4 antes de generarlo, proponiendo el nombre del partido, y recordar el elegido para ese proyecto en ese equipo.

#### Scenario: Por defecto
- **WHEN** el partido se llama «Peñón vs Rivas» y no se ha escrito otro nombre
- **THEN** se genera `Peñón vs Rivas.mp4`

#### Scenario: Elegir otro
- **WHEN** el usuario escribe «Set 1», cierra la aplicación y reabre el proyecto
- **THEN** el nombre sigue siendo «Set 1» y se genera `Set 1.mp4`

#### Scenario: Cambiar el nombre del partido
- **WHEN** no se ha escrito otro nombre y se cambia el del partido
- **THEN** se propone el nuevo

#### Scenario: Dejarlo vacío
- **WHEN** el usuario borra el nombre
- **THEN** vuelve a proponerse el del partido

#### Scenario: Escribir la extensión
- **WHEN** el usuario escribe `Set 1.mp4`
- **THEN** se genera `Set 1.mp4`, sin repetir la extensión

### Requirement: Nombres válidos en Windows
La aplicación MUST generar el vídeo aunque el nombre elegido o el del partido no sirvan como nombre de archivo en Windows, adaptándolo.

#### Scenario: Caracteres no admitidos
- **WHEN** el nombre es `Final: A/B`
- **THEN** se genera `Final A B.mp4`

#### Scenario: Nombre reservado
- **WHEN** el nombre es `CON`
- **THEN** se genera un archivo con un nombre parecido que Windows admite

#### Scenario: Nada aprovechable
- **WHEN** ni el nombre escrito ni el del partido tienen caracteres que se puedan usar
- **THEN** se genera `partido.mp4`
