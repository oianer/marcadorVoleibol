# Spec Delta

## ADDED Requirements

### Requirement: Campos numéricos con fondo blanco
En «Diseño», los campos numéricos de «Tamaños», «Caja» y «Posición y escala» MUST tener el mismo fondo blanco que el resto de los campos de texto de la aplicación, con la misma línea de color de acento y el mismo aspecto al enfocarse o con un valor no válido.

#### Scenario: Mismo fondo que los demás campos
- **WHEN** se abre «Diseño»
- **THEN** los campos de «Números», «Opacidad» y «Horizontal» tienen el mismo fondo que «Nombre del diseño»

#### Scenario: Valor no válido
- **WHEN** se escribe un valor fuera de rango
- **THEN** el campo sigue con fondo blanco y se marca con el borde de aviso

### Requirement: Etiqueta junto al campo en Posición y escala
En «Posición y escala», cada etiqueta de «Horizontal», «Vertical» y «Escala» MUST ir inmediatamente antes de su campo, sin un hueco entre ambos, y los campos de las tres filas MUST NOT tocarse ni superponerse, desde 360 px de ancho.

#### Scenario: Etiqueta y campo juntos
- **WHEN** se abre «Posición y escala»
- **THEN** cada etiqueta queda a continuación de su campo y a la derecha de la cuadrícula

#### Scenario: Campos separados
- **WHEN** se miran «Horizontal», «Vertical» y «Escala» a 1280 px y a 360 px
- **THEN** ningún campo toca ni cubre al de la fila contigua

### Requirement: Cuándo se ve tras Formato
En «Diseño», el recuadro «Cuándo se ve» MUST ir a continuación de «Formato» y antes de «Se muestra». Su contenido y su comportamiento no cambian.

#### Scenario: Orden de los recuadros
- **WHEN** se abre «Diseño»
- **THEN** los recuadros de ajustes van en este orden: «Formato», «Cuándo se ve», «Se muestra», «Apariencia», «Tamaños», «Caja» y «Posición y escala»

#### Scenario: Sigue guardando
- **WHEN** se elige «Al comenzar el vídeo» en «Cuándo se ve»
- **THEN** el cambio se guarda en el proyecto y vale para todos sus diseños, como hasta ahora
