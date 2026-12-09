# video-composition Specification

## Purpose

Fusionar el marcador con el vídeo original en un MP4 nuevo que conserve sus características y solo se dé por bueno tras comprobarlo.

## Requirements

### Requirement: Original intacto
El programa MUST NOT modificar, mover ni borrar el vídeo original.

#### Scenario: Salida sobre el original
- **WHEN** la ruta de salida coincide con la del original
- **THEN** se rechaza

### Requirement: Sin sobrescribir sin permiso
El programa MUST pedir confirmación antes de reemplazar un archivo existente.

#### Scenario: Rechazar
- **WHEN** ya existe el archivo de salida y el usuario no confirma
- **THEN** el existente queda intacto

### Requirement: Conservar el vídeo
El MP4, en H.264, MUST conservar resolución, relación de aspecto, orientación, velocidad, instantes de los fotogramas y duración.

#### Scenario: Comparar
- **WHEN** se procesa un vídeo 1920x1080 a 50 fps
- **THEN** el resultado tiene la misma resolución, frecuencia y número de fotogramas

### Requirement: Conservar el audio
El programa MUST copiar el audio sin recodificar si es compatible con MP4; si no, MUST recodificarlo con calidad alta e informar. La sincronización se mantiene.

#### Scenario: Compatible
- **WHEN** el original tiene audio AAC
- **THEN** el resultado contiene ese audio sin recodificar

#### Scenario: Incompatible
- **WHEN** el original tiene un audio no admitido en MP4
- **THEN** se recodifica y se informa del motivo

#### Scenario: Sin audio
- **WHEN** el original no tiene audio
- **THEN** el vídeo se genera igualmente

### Requirement: Calidad
El programa MUST ofrecer perfiles de calidad comprensibles, con un valor equilibrado por defecto, y MUST NOT presentar ninguno como copia sin pérdidas.

#### Scenario: Elegir
- **WHEN** el usuario abre las opciones
- **THEN** puede elegir rápida, equilibrada o alta con una explicación breve

### Requirement: Espacio en disco
El programa MUST estimar el tamaño de salida y advertir antes de empezar si puede faltar espacio.

#### Scenario: Espacio justo
- **WHEN** la estimación supera el espacio libre
- **THEN** se advierte con ambas cifras

### Requirement: Comprobar el resultado
El programa MUST informar de éxito solo tras comprobar que cada archivo existe, es legible y tiene la resolución y duración esperadas, y MUST NOT dejar archivos parciales con el nombre definitivo.

#### Scenario: Fallo a mitad
- **WHEN** el proceso falla o se cancela
- **THEN** no se informa de éxito ni queda un archivo incompleto con el nombre final
