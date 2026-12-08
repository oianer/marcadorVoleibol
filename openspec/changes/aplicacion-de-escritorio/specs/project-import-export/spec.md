# Spec Delta

## ADDED Requirements

### Requirement: Partidos anotados en la web
La aplicación MUST importar los ZIP exportados por la web publicada y permitir ajustarlos a un vídeo.

#### Scenario: Anotado durante el partido
- **WHEN** se importa un partido anotado en la web con el cronómetro, se elige su vídeo y se desplazan los eventos hasta que coinciden
- **THEN** se puede generar el vídeo sin volver a anotar

## MODIFIED Requirements

### Requirement: Exportar
El sistema MUST exportar como copia de seguridad un ZIP con todo lo necesario para reconstruir el proyecto, salvo el vídeo: datos, equipos, escudos, reglas, estado inicial, eventos con sus tiempos y diseños. Exportar MUST NOT ser necesario para generar el vídeo.

#### Scenario: Ida y vuelta
- **WHEN** se exporta un proyecto y se importa en otro equipo
- **THEN** contenido, escudos, cronología y diseños son idénticos
