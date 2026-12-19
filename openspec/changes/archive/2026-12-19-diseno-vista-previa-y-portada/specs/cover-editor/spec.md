# Spec Delta

## MODIFIED Requirements

### Requirement: Fondo de la portada
El sistema MUST permitir elegir como fondo un color liso, un degradado de dos colores con su dirección, una imagen propia ajustada o recortada a la portada, o el primer fotograma de la grabación, y poner encima un velo de color con opacidad de 0 a 100 %. Por defecto, el color de fondo del diseño. Con «Imagen» y sin imagen cargada MUST ofrecerse «Elegir imagen»; con una imagen, «Cambiar imagen» y «Eliminar imagen», como con los escudos.

#### Scenario: Imagen de fondo con velo
- **WHEN** se elige una foto del pabellón como fondo con un velo negro al 60 %
- **THEN** la portada muestra la foto oscurecida y los textos se leen encima

#### Scenario: Elegir y cambiar la imagen
- **WHEN** se elige «Imagen» como fondo
- **THEN** se ofrece «Elegir imagen» y, tras cargar una foto, en su lugar se ofrecen «Cambiar imagen» y «Eliminar imagen»

#### Scenario: Eliminar la imagen
- **WHEN** se pulsa «Eliminar imagen»
- **THEN** la portada vuelve al color de fondo del diseño, «Fondo» sigue en «Imagen» y se ofrece de nuevo «Elegir imagen»

#### Scenario: Primer fotograma
- **WHEN** el fondo es el primer fotograma y el proyecto tiene vídeo
- **THEN** la vista previa y el vídeo muestran ese fotograma detrás de la portada

#### Scenario: Primer fotograma sin vídeo
- **WHEN** el fondo es el primer fotograma y el proyecto aún no tiene vídeo
- **THEN** la vista previa muestra el color de fondo del diseño y lo indica

### Requirement: Patrocinador en la portada
«Añadir» en el editor de la portada MUST ofrecer también un patrocinador de la biblioteca, que se añade como imagen con su logo y se mueve y ajusta como los demás elementos; si no estaba entre los patrocinadores del proyecto, MUST añadirse a ellos. Si la biblioteca está vacía, «Añadir patrocinador» MUST llevar a la pestaña «Patrocinadores» del proyecto.

#### Scenario: Patrocinador principal en la portada
- **WHEN** se añade a la portada el patrocinador «Panadería Goxua» desde la biblioteca
- **THEN** su logo aparece en la portada y el patrocinador figura en los del proyecto

#### Scenario: Biblioteca vacía
- **WHEN** la biblioteca no tiene patrocinadores y se pulsa «Añadir patrocinador»
- **THEN** se abre la pestaña «Patrocinadores» del proyecto, sin diálogo

## ADDED Requirements

### Requirement: Personalizar elementos
El apartado donde se elige un elemento de la portada y se ajustan su tamaño, alineación, color, opacidad, tipografía y capa MUST llamarse «Personalizar elementos».

#### Scenario: Seleccionar en la vista previa
- **WHEN** se pulsa el nombre del partido en la vista previa de la portada
- **THEN** se despliega «Personalizar elementos» con ese elemento elegido
