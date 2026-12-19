# Spec Delta

## ADDED Requirements

### Requirement: Ajustes numéricos compactos
En «Diseño», los ajustes numéricos de «Tamaños», «Caja» y «Posición y escala» MUST mostrarse en celdas con el nombre encima y un campo estrecho debajo, con el ancho justo para tres cifras y un decimal, hasta tres celdas por fila y alineadas entre filas, desde 360 px de ancho. La unidad («%») MUST ir detrás del campo y no en el nombre. Cada campo MUST conservar para los lectores de pantalla su nombre completo, con la unidad.

#### Scenario: Tamaños en una fila
- **WHEN** se abre «Diseño», en cualquier ancho desde 360 px
- **THEN** «Números», «Nombres» y «Escudos» ocupan una sola fila de celdas

#### Scenario: Caja en dos filas
- **WHEN** se abre «Diseño»
- **THEN** «Opacidad», «Esquinas» y «Separación» van en la primera fila y «Borde» y «Color del borde» en la segunda

#### Scenario: Unidad detrás del campo
- **WHEN** se mira «Opacidad»
- **THEN** el nombre no lleva «(%)» y el «%» aparece detrás del campo

#### Scenario: Nombre completo para lectores de pantalla
- **WHEN** un lector de pantalla llega al campo «Esquinas»
- **THEN** lo anuncia como «Radio de las esquinas»

### Requirement: Posición junto a la cuadrícula
En «Posición y escala», la cuadrícula de anclajes MUST ir a la izquierda con «Posición» encima, y «Horizontal», «Vertical» y «Escala» MUST ir a su derecha, uno debajo de otro, con la etiqueta al lado del campo y sin pasar del alto de la cuadrícula. MUST NOT haber una nota aparte de «Distancia al borde»; el «%» detrás de «Horizontal» y «Vertical» indica que es un porcentaje del vídeo.

#### Scenario: Disposición
- **WHEN** se abre «Posición y escala»
- **THEN** los tres números quedan a la derecha de la cuadrícula, dentro de su alto

#### Scenario: Arrastrar en la vista previa
- **WHEN** se mueve el marcador en la vista previa
- **THEN** «Horizontal» y «Vertical» muestran la nueva distancia, como hasta ahora

### Requirement: Validación sin cambios en las celdas
Los límites y la validación de cada ajuste MUST seguir siendo los mismos. Un valor fuera de rango MUST mostrar «Entre X y Y.» debajo de la fila de su celda, marcar el campo como no válido y no cambiar el marcador.

#### Scenario: Valor fuera de rango
- **WHEN** se escribe 300 en «Números»
- **THEN** aparece «Entre 12 y 200.» debajo de la fila y el marcador no cambia

#### Scenario: Corregir el valor
- **WHEN** después se escribe 60
- **THEN** el aviso desaparece y los números del marcador pasan a 60
