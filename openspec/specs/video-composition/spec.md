# video-composition Specification

## Purpose

Fusionar el marcador con el vídeo original en un MP4 nuevo que conserve sus características y solo se dé por bueno tras comprobarlo.

## Requirements

### Requirement: Original intacto
El programa MUST NOT modificar, mover ni borrar el vídeo original.

#### Scenario: Salida sobre el original
- **WHEN** el nombre elegido es el del original y la carpeta de destino es la suya
- **THEN** el resultado se guarda con un número y el original queda intacto

### Requirement: Conservar el vídeo
El MP4, en H.264, MUST conservar resolución, relación de aspecto, orientación, velocidad, instantes de los fotogramas y duración de la grabación. Si el proyecto tiene presentación, esta MUST ir antes, a la resolución del vídeo, y los instantes de la grabación se desplazan exactamente lo que dure.

#### Scenario: Comparar
- **WHEN** se procesa un vídeo 1920x1080 a 50 fps sin presentación
- **THEN** el resultado tiene la misma resolución, frecuencia y número de fotogramas

#### Scenario: Con presentación
- **WHEN** se procesa un vídeo de 25 minutos con 18 segundos de presentación
- **THEN** el resultado dura 25 minutos y 18 segundos y la grabación está completa

### Requirement: Conservar el audio
Sin presentación, el programa MUST copiar el audio sin recodificar si es compatible con MP4; si no, MUST recodificarlo con calidad alta e informar. Con presentación, MUST recodificarlo con calidad alta, con silencio mientras dure, e informar. La sincronización se mantiene.

#### Scenario: Compatible
- **WHEN** el original tiene audio AAC y no hay presentación
- **THEN** el resultado contiene ese audio sin recodificar

#### Scenario: Incompatible
- **WHEN** el original tiene un audio no admitido en MP4
- **THEN** se recodifica y se informa del motivo

#### Scenario: Con presentación
- **WHEN** el proyecto tiene presentación
- **THEN** el audio del juego sigue sincronizado con la imagen y se informa de que se ha recodificado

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
