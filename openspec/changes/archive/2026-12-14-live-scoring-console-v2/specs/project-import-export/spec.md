# Spec Delta

## MODIFIED Requirements

### Requirement: Partidos anotados en la web
La aplicación MUST importar los ZIP exportados por la web publicada y permitir ajustarlos a un vídeo. Las reglas de cada set con que se anotó el partido MUST pasar al proyecto.

#### Scenario: Anotado durante el partido
- **WHEN** se importa un partido anotado en la web, se elige su vídeo y se desplazan los eventos hasta que coinciden
- **THEN** se puede generar el vídeo sin volver a anotar

#### Scenario: Reglas cambiadas al anotar
- **WHEN** se importa un partido anotado al mejor de 3 con los sets a 21 puntos y 3 tiempos muertos
- **THEN** el proyecto tiene esas reglas en «Sets» y el marcador de cada set coincide con el anotado
