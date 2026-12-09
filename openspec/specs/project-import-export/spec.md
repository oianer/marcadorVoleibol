# project-import-export Specification

## Purpose

Guardar un proyecto completo en un archivo ZIP, que sirve de copia de seguridad y para traer a la aplicación los partidos anotados en la web.

## Requirements

### Requirement: Exportar
El sistema MUST exportar como copia de seguridad un ZIP con todo lo necesario para reconstruir el proyecto, salvo el vídeo: datos, equipos, escudos, reglas, estado inicial, eventos con sus tiempos y diseños. Exportar MUST NOT ser necesario para generar el vídeo.

#### Scenario: Ida y vuelta
- **WHEN** se exporta un proyecto y se importa en otro equipo
- **THEN** contenido, escudos, cronología y diseños son idénticos

### Requirement: Autosuficiencia para el renderer
El paquete MUST incluir el marcador ya calculado, con su aspecto y el instante de cada cambio, para generarlo sin aplicar reglas de voleibol ni acceder a la web.

#### Scenario: Cambios
- **WHEN** un proyecto tiene un punto en 18,5 s
- **THEN** el paquete indica que desde el milisegundo 18500 se muestra el marcador con ese punto

#### Scenario: Incoherencia
- **WHEN** los datos calculados no corresponden al proyecto del paquete
- **THEN** se puede detectar a partir del propio paquete

### Requirement: Proyectos incompletos
El sistema MUST permitir exportar como copia proyectos sin eventos o con tiempos ausentes, negativos o desordenados, avisando de que no se podrá generar el vídeo y marcándolo en el paquete.

#### Scenario: Eventos sin tiempo
- **WHEN** se exporta con tres eventos sin tiempo
- **THEN** se avisa, se permite continuar y el paquete queda marcado como no apto para vídeo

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

### Requirement: Validar al importar
El sistema MUST validar por completo el paquete antes de guardar y mostrar errores comprensibles.

#### Scenario: Corrupto
- **WHEN** se importa un archivo que no es ZIP, o al que le faltan o tiene dañados datos obligatorios
- **THEN** se explica el problema y no se guarda nada

#### Scenario: Tamaño excesivo
- **WHEN** el contenido descomprimido supera el límite
- **THEN** se rechaza sin bloquear la aplicación

### Requirement: No pisar proyectos
El sistema MUST preguntar, si se importa un proyecto que ya existe, si se reemplaza o se guarda como copia.

#### Scenario: Ya existe
- **WHEN** se importa un proyecto ya presente y el usuario elige copia
- **THEN** quedan ambos

### Requirement: Partidos anotados en la web
La aplicación MUST importar los ZIP exportados por la web publicada y permitir ajustarlos a un vídeo.

#### Scenario: Anotado durante el partido
- **WHEN** se importa un partido anotado en la web con el cronómetro, se elige su vídeo y se desplazan los eventos hasta que coinciden
- **THEN** se puede generar el vídeo sin volver a anotar
