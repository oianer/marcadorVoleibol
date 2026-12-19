# Spec Delta

## ADDED Requirements

### Requirement: Dibujo admitido por el renderer
El marcador, la portada y la alineación MUST dibujarse solo con los elementos y atributos SVG que el `.exe` acepta antes de rasterizar, en cualquier formato, acabado y combinación de elementos visibles, de modo que el navegador y el `.exe` muestren lo mismo.

#### Scenario: Acabado televisivo en el `.exe`
- **WHEN** se genera el vídeo de un proyecto con acabado televisivo
- **THEN** el `.exe` acepta todos los marcadores y cada imagen coincide con la vista previa salvo en el suavizado de bordes

#### Scenario: Combinaciones
- **WHEN** las pruebas dibujan los dos formatos con los dos acabados y todos los elementos visibles y ocultos
- **THEN** ningún dibujo usa un elemento o atributo fuera de los admitidos
