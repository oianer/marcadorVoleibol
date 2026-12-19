# Spec Delta

## ADDED Requirements

### Requirement: Campos editables visibles
Todo campo en el que se escribe (texto, número, fecha, hora y tiempo), en las secciones del proyecto, en sus diálogos y en la cabecera, MUST llevar en reposo una línea fina del color del foco, para que se vea dónde escribir. Con el foco MUST verse el anillo de siempre y, con un error, la línea roja. Desplegables, interruptores, casillas, selectores de color y de archivo MUST NOT llevarla.

#### Scenario: Campo sin tocar
- **WHEN** se abre «Partido» en un proyecto nuevo
- **THEN** «Nombre del partido», «Lugar» y los demás campos de texto se distinguen por su línea fina azul sin pulsarlos

#### Scenario: Campo numérico en una fila
- **WHEN** se mira «Opacidad (%)» en «Diseño»
- **THEN** el número lleva la misma línea, sin tocar los divisores de la lista

#### Scenario: Desplegable
- **WHEN** se mira «Tipografía» en «Diseño»
- **THEN** no lleva línea

### Requirement: Títulos de grupo legibles
Los títulos de cada grupo («Partido», «Formato», «Se muestra», «Nombres»…) y las etiquetas que van encima de un campo MUST usar un gris más oscuro que el de los textos de nota, el mismo tono que la etiqueta «Código del partido» de la portada web, en modo claro y oscuro.

#### Scenario: Diseño en modo claro
- **WHEN** se abre «Diseño» en modo claro
- **THEN** «Formato» y «Se muestra» se leen con claridad sobre el fondo y los textos de nota siguen en su gris
