# Spec Delta

## MODIFIED Requirements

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
