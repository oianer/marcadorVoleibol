# Spec Delta

## MODIFIED Requirements

### Requirement: Cabecera del proyecto
Con un proyecto abierto, la cabecera MUST mostrar su nombre, a su derecha un lápiz para cambiarlo allí mismo y, al final de la línea, «Volver». El campo que aparece al pulsar el lápiz MUST tener el mismo aspecto que los demás campos de texto, con su línea fina. Intro o salir del campo guarda; Escape cancela; un nombre vacío conserva el anterior. Las secciones MUST NOT repetir su nombre como título visible.

#### Scenario: Cambiar el nombre
- **WHEN** se pulsa el lápiz, se escribe otro nombre y se confirma con Intro
- **THEN** la cabecera, «Partido» y el nombre propuesto para el vídeo muestran el nuevo

#### Scenario: Cancelar
- **WHEN** se pulsa el lápiz, se escribe y se pulsa Escape
- **THEN** el nombre sigue siendo el anterior

#### Scenario: Aspecto del campo
- **WHEN** se pulsa el lápiz
- **THEN** el campo se ve con el fondo, la línea y el anillo de foco de los demás campos de texto
