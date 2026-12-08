# Spec Delta

## ADDED Requirements

### Requirement: Nunca sobrescribir
El programa MUST NOT reemplazar ningún archivo. Si el nombre del resultado está ocupado en la carpeta de destino, MUST añadir antes de la extensión ` (1)`, o el primer número libre, sin preguntar.

#### Scenario: Ya existe
- **WHEN** la carpeta contiene `Final.mp4` y se genera `Final.mp4`
- **THEN** se crea `Final (1).mp4` y el anterior queda intacto

#### Scenario: Varios
- **WHEN** existen `Final.mp4` y `Final (1).mp4`
- **THEN** se crea `Final (2).mp4`

#### Scenario: Hueco
- **WHEN** existen `Final.mp4` y `Final (2).mp4`
- **THEN** se crea `Final (1).mp4`

#### Scenario: Aparece mientras se genera
- **WHEN** alguien crea un archivo con ese nombre antes de que termine
- **THEN** el resultado se guarda con número y se indica su ruta

## MODIFIED Requirements

### Requirement: Original intacto
El programa MUST NOT modificar, mover ni borrar el vídeo original.

#### Scenario: Salida sobre el original
- **WHEN** el nombre elegido es el del original y la carpeta de destino es la suya
- **THEN** el resultado se guarda con un número y el original queda intacto

## REMOVED Requirements

### Requirement: Sin sobrescribir sin permiso
**Reason**: ya no se reemplaza nunca; lo sustituye «Nunca sobrescribir».
**Migration**: para sustituir un vídeo anterior, borrarlo antes de generar.
