# Spec Delta

## MODIFIED Requirements

### Requirement: Versión de esquema
Todo paquete MUST indicar su versión de esquema y MUST exportarse con la versión más baja capaz de representar su contenido, para que las versiones anteriores de la aplicación sigan abriendo lo que entienden: la 3 si no usa nada posterior, la 4 si es un amistoso y la siguiente libre si tiene una portada personalizada. El sistema MUST migrar las anteriores al importar, igual que los proyectos ya guardados en el disco al abrirlos, sin perder datos.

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
- **THEN** se conservan sus datos sin cambios, con la portada «Clásica» antes de la grabación

#### Scenario: Exportar un partido oficial
- **WHEN** se exporta un partido al mejor de 5 con la portada sin tocar
- **THEN** el paquete lleva la versión 3 y lo abre también una versión anterior de la aplicación

#### Scenario: Exportar un amistoso
- **WHEN** se exporta un amistoso con la portada sin tocar
- **THEN** el paquete lleva la versión 4 y una versión anterior lo rechaza indicando que hace falta una más reciente

#### Scenario: Exportar una portada personalizada
- **WHEN** se exporta un proyecto con un elemento de la portada movido o con la portada encima del vídeo
- **THEN** el paquete lleva la versión nueva, con las imágenes añadidas dentro, y una versión anterior lo rechaza indicando que hace falta una más reciente

#### Scenario: Proyecto ya guardado
- **WHEN** se abre un proyecto creado antes de este cambio
- **THEN** funciona sin que el usuario tenga que hacer nada

#### Scenario: Aspecto conservado
- **WHEN** se migra un diseño usado en vídeos 16:9, con nombre corto en los dos equipos o en ninguno
- **THEN** el marcador queda en el mismo sitio y mostrando los mismos nombres que antes
