# Spec Delta

## ADDED Requirements

### Requirement: Columna de la vista previa en «Diseño»
En una ventana ancha, la columna izquierda de «Diseño» MUST llevar, de arriba abajo: la vista previa del marcador, «Modificar valores marcador», la resolución y el momento, y después la portada y la alineación con su vista previa. La columna derecha MUST seguir con los diseños guardados y sus ajustes. En una ventana estrecha MUST verse todo en una sola columna, con la portada y la alineación al final.

#### Scenario: Ventana ancha
- **WHEN** se abre «Diseño» en una ventana de 1280 px de ancho
- **THEN** bajo «Modificar valores marcador» están «Resolución» y «Momento» y, debajo, «Portada», «Alineación» y la vista previa de la portada

#### Scenario: Ventana estrecha
- **WHEN** se abre «Diseño» en un móvil en vertical
- **THEN** la portada y la alineación aparecen después de los ajustes del marcador
