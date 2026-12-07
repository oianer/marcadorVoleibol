# Spec Delta

## Purpose

Guardar un proyecto completo en un archivo ZIP independiente del navegador, que sirve de copia de seguridad y de entrada para VolleyScore Renderer.

## ADDED Requirements

### Requirement: Exportar
El sistema MUST exportar un ZIP con todo lo necesario para reconstruir el proyecto: datos, equipos, escudos, reglas, estado inicial, eventos con sus tiempos y diseños.

#### Scenario: Ida y vuelta
- **WHEN** se exporta un proyecto y se importa en otro navegador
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
Todo paquete MUST indicar su versión de esquema, empezando en 1, y el sistema MUST migrar las anteriores al importar.

#### Scenario: Versión futura
- **WHEN** se importa un paquete con versión superior a la conocida
- **THEN** se rechaza indicando que hace falta una aplicación más reciente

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
