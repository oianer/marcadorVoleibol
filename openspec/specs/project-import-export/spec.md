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

### Requirement: Importar por código
La aplicación MUST permitir importar un partido anotado en directo escribiendo su código de lectura, con conexión, y MUST explicar el problema si no hay conexión, el código no existe o el partido ha caducado. Importar un ZIP MUST seguir funcionando sin conexión.

#### Scenario: Código válido
- **WHEN** se escribe el código de un partido de la nube
- **THEN** se muestran los equipos, el resultado y los sets para elegir qué importar

#### Scenario: Sin conexión
- **WHEN** se intenta importar por código sin conexión
- **THEN** se indica que hace falta conexión y no se crea ningún proyecto

#### Scenario: Partido en curso
- **WHEN** se importa un partido que aún se está anotando
- **THEN** se avisa de que se importa lo anotado hasta ese momento

### Requirement: Partido entero o por sets
Al importar un partido de la nube, la aplicación MUST permitir elegir el partido entero, que da un único proyecto, o varios sets, que dan un proyecto por set con su estado inicial: número de set, resultado de los sets anteriores y saque.

#### Scenario: Un set
- **WHEN** se importa solo el set 2 de un partido cuyo primer set acabó 25-21 para el local
- **THEN** se crea un proyecto que empieza en el set 2, con 1-0 en sets y el resultado 25-21 del set anterior, y solo los eventos del set 2

#### Scenario: Partido entero
- **WHEN** se importa el partido entero
- **THEN** se crea un proyecto con todos los sets y eventos

#### Scenario: Nombre
- **WHEN** se importan los sets 1 y 3
- **THEN** se crean dos proyectos con el nombre del partido y el número del set

### Requirement: Proyecto local tras importar
Un proyecto importado de la nube MUST ser independiente de ella: sus cambios MUST NOT enviarse a la nube, y los cambios posteriores en la nube MUST NOT modificarlo.

#### Scenario: Corregir en el escritorio
- **WHEN** se corrige un punto en el proyecto importado
- **THEN** quien sigue el partido en directo no ve el cambio

#### Scenario: Importar otra vez
- **WHEN** se importa de nuevo un partido ya importado
- **THEN** se pregunta si se reemplaza o se guarda como copia
