# Spec Delta

## MODIFIED Requirements

### Requirement: Versión de esquema
Todo paquete MUST indicar su versión de esquema. La versión actual es la 4, pero un proyecto que no es un amistoso MUST exportarse con la versión 3, porque su contenido es el mismo, para que las versiones anteriores de la aplicación lo sigan abriendo. El sistema MUST migrar las anteriores al importar, igual que los proyectos ya guardados en el disco al abrirlos, sin perder datos.

#### Scenario: Versión futura
- **WHEN** se importa un paquete con versión superior a la conocida
- **THEN** se rechaza indicando que hace falta una aplicación más reciente

#### Scenario: Paquete de la versión 1
- **WHEN** se importa un ZIP de la versión 1
- **THEN** se conservan sus datos, con 2 tiempos muertos por set y ninguno pedido, y sin presentación activada

#### Scenario: Paquete de la versión 2
- **WHEN** se importa un ZIP de la versión 2, como los de la web publicada
- **THEN** se conservan sus datos, sin presentación activada

#### Scenario: Paquete de la versión 3
- **WHEN** se importa un ZIP de la versión 3
- **THEN** se conservan sus datos sin cambios

#### Scenario: Exportar un partido oficial
- **WHEN** se exporta un partido al mejor de 5
- **THEN** el paquete lleva la versión 3 y lo abre también una versión anterior de la aplicación

#### Scenario: Exportar un amistoso
- **WHEN** se exporta un amistoso
- **THEN** el paquete lleva la versión 4 y una versión anterior lo rechaza indicando que hace falta una más reciente

#### Scenario: Proyecto ya guardado
- **WHEN** se abre un proyecto creado antes de este cambio
- **THEN** funciona sin que el usuario tenga que hacer nada

#### Scenario: Aspecto conservado
- **WHEN** se migra un diseño usado en vídeos 16:9, con nombre corto en los dos equipos o en ninguno
- **THEN** el marcador queda en el mismo sitio y mostrando los mismos nombres que antes

## ADDED Requirements

### Requirement: Importar un amistoso
Al importar un amistoso anotado en la web, el proyecto MUST quedar como amistoso, con sus sets cortados y, si terminó, con su fin del partido.

#### Scenario: Amistoso terminado
- **WHEN** se importa por código un amistoso terminado 2-2 con un set cerrado en 18-15
- **THEN** el proyecto es un amistoso con ese set ganado 18-15 y el partido terminado en empate
