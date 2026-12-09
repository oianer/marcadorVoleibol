# Spec Delta

## MODIFIED Requirements

### Requirement: Versión de esquema
Todo paquete MUST indicar su versión de esquema, que es la 3, y el sistema MUST migrar las anteriores al importar, igual que los proyectos ya guardados en el disco al abrirlos, sin perder datos.

#### Scenario: Versión futura
- **WHEN** se importa un paquete con versión superior a la conocida
- **THEN** se rechaza indicando que hace falta una aplicación más reciente

#### Scenario: Paquete de la versión 1
- **WHEN** se importa un ZIP de la versión 1
- **THEN** se conservan sus datos, con 2 tiempos muertos por set y ninguno pedido, y sin presentación activada

#### Scenario: Paquete de la versión 2
- **WHEN** se importa un ZIP de la versión 2, como los de la web publicada
- **THEN** se conservan sus datos, sin presentación activada

#### Scenario: Proyecto ya guardado
- **WHEN** se abre un proyecto creado antes de este cambio
- **THEN** funciona sin que el usuario tenga que hacer nada

#### Scenario: Aspecto conservado
- **WHEN** se migra un diseño usado en vídeos 16:9, con nombre corto en los dos equipos o en ninguno
- **THEN** el marcador queda en el mismo sitio y mostrando los mismos nombres que antes
