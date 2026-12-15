# Spec Delta

## MODIFIED Requirements

### Requirement: Conservar el vídeo
El MP4, en H.264, MUST conservar resolución, relación de aspecto, orientación, velocidad, instantes de los fotogramas y duración de la grabación. La resolución es la única excepción, y solo si la persona acepta bajarla para cumplir el peso máximo. Si el proyecto tiene pantallas antes de la grabación, MUST ir antes, a la resolución del vídeo, y los instantes de la grabación se desplazan exactamente lo que duren. Una portada encima del vídeo MUST NOT desplazarlos.

#### Scenario: Comparar
- **WHEN** se procesa un vídeo 1920x1080 a 50 fps sin presentación
- **THEN** el resultado tiene la misma resolución, frecuencia y número de fotogramas

#### Scenario: Con presentación
- **WHEN** se procesa un vídeo de 25 minutos con 18 segundos de presentación antes de la grabación
- **THEN** el resultado dura 25 minutos y 18 segundos y la grabación está completa

#### Scenario: Portada encima del vídeo
- **WHEN** se procesa un vídeo de 25 minutos cuya única pantalla es la portada encima de él
- **THEN** el resultado dura 25 minutos, con el mismo número de fotogramas que el original

#### Scenario: Resolución reducida aceptada
- **WHEN** se acepta pasar un vídeo 3840x2160 a 50 fps a Full HD
- **THEN** el resultado mide 1920x1080, mantiene los 50 fps, el número de fotogramas, la duración, la relación de aspecto y la orientación, y el marcador conserva su posición y proporción

### Requirement: Conservar el audio
Sin pantallas antes de la grabación, el programa MUST copiar el audio sin recodificar si es compatible con MP4; si no, MUST recodificarlo con calidad alta e informar. Con pantallas antes de la grabación, MUST recodificarlo con calidad alta, con silencio mientras duren, e informar. La sincronización se mantiene.

#### Scenario: Compatible
- **WHEN** el original tiene audio AAC y no hay presentación
- **THEN** el resultado contiene ese audio sin recodificar

#### Scenario: Incompatible
- **WHEN** el original tiene un audio no admitido en MP4
- **THEN** se recodifica y se informa del motivo

#### Scenario: Con presentación
- **WHEN** el proyecto tiene pantallas antes de la grabación
- **THEN** el audio del juego sigue sincronizado con la imagen y se informa de que se ha recodificado

#### Scenario: Solo la portada encima del vídeo
- **WHEN** la única pantalla es la portada encima del vídeo y el audio es AAC
- **THEN** el audio se copia sin recodificar

#### Scenario: Sin audio
- **WHEN** el original no tiene audio
- **THEN** el vídeo se genera igualmente
