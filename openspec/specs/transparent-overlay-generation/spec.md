# transparent-overlay-generation Specification

## Purpose

Dibujar el marcador transparente con el diseño del proyecto y cambiarlo en el instante exacto del vídeo.

## Requirements

### Requirement: Fidelidad al diseño
El marcador generado MUST coincidir con la vista previa en diseño, escudos, colores, textos, tipografía, puntos, sets y saque.

#### Scenario: Sin la fuente instalada
- **WHEN** se genera en un equipo sin la tipografía elegida instalada
- **THEN** el marcador la usa igualmente

#### Scenario: Comparación
- **WHEN** se compara la imagen generada con la del navegador para el mismo estado
- **THEN** solo difieren en el suavizado de bordes

### Requirement: Precisión temporal
Cada cambio MUST verse desde el primer fotograma cuyo instante sea igual o posterior al del evento, sin error acumulado.

#### Scenario: Frecuencias
- **WHEN** se procesan vídeos de 25, 29,97, 30, 50 y 60 fps con decenas de cambios
- **THEN** ningún fotograma muestra un marcador equivocado

#### Scenario: Frecuencia variable
- **WHEN** se procesa un vídeo de frecuencia variable
- **THEN** los cambios caen en su instante y los fotogramas conservan el suyo

#### Scenario: Simultáneos
- **WHEN** dos eventos tienen el mismo tiempo
- **THEN** se muestra el resultado del último según el orden de la cronología

### Requirement: Aparición y desaparición
El marcador MUST ser visible solo en el intervalo definido en el proyecto.

#### Scenario: Antes del inicio
- **WHEN** el marcador empieza en 02:10
- **THEN** no hay nada superpuesto antes de 02:10

### Requirement: Posición y proporción
El marcador MUST mantener posición y proporciones en cualquier resolución y orientación, sin salirse del vídeo.

#### Scenario: Vertical
- **WHEN** el vídeo es 1080x1920
- **THEN** el marcador aparece completo y sin deformar

### Requirement: Uso contenido de temporales
El número de imágenes temporales MUST depender de los estados distintos del marcador y no de la duración del vídeo.

#### Scenario: Partido largo
- **WHEN** un vídeo de dos horas tiene 200 cambios
- **THEN** se generan como mucho unas 200 imágenes

### Requirement: Dibujo admitido por el renderer
El marcador, la portada y la alineación MUST dibujarse solo con los elementos y atributos SVG que el `.exe` acepta antes de rasterizar, en cualquier formato, acabado y combinación de elementos visibles, de modo que el navegador y el `.exe` muestren lo mismo.

#### Scenario: Acabado televisivo en el `.exe`
- **WHEN** se genera el vídeo de un proyecto con acabado televisivo
- **THEN** el `.exe` acepta todos los marcadores y cada imagen coincide con la vista previa salvo en el suavizado de bordes

#### Scenario: Combinaciones
- **WHEN** las pruebas dibujan los dos formatos con los dos acabados y todos los elementos visibles y ocultos
- **THEN** ningún dibujo usa un elemento o atributo fuera de los admitidos
