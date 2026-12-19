# cover-editor Specification

## Purpose

Permitir componer la portada del vídeo a mano: colocar, ajustar y añadir textos e imágenes sobre un fondo elegido, partiendo de una plantilla, con una vista previa que es a la vez el editor.

## Requirements

### Requirement: Elementos de la portada
La portada MUST componerse de elementos: competición y categoría, nombre del partido, escudo y nombre de cada equipo, «vs», fecha y hora, lugar y nota. Cada uno MUST poderse mostrar u ocultar, y los que dependen de un dato vacío MUST NOT verse ni dejar hueco.

#### Scenario: Ocultar el lugar
- **WHEN** se oculta el elemento del lugar
- **THEN** la portada no lo muestra aunque el lugar esté relleno

#### Scenario: Dato vacío
- **WHEN** el elemento de la fecha está visible pero el partido no tiene fecha ni hora
- **THEN** no se ve nada en su sitio

#### Scenario: Equipo sin escudo
- **WHEN** un equipo no tiene escudo
- **THEN** su elemento de escudo no se ve y su nombre queda donde estaba

### Requirement: Mover y ajustar elementos
El sistema MUST permitir, sobre la vista previa, seleccionar un elemento y moverlo arrastrándolo, con ratón o dedo, o con las flechas, en pasos de 0,5 % o de 5 % con `Mayús`, y cambiar su tamaño, alineación del texto (izquierda, centro, derecha), color, opacidad y tipografía. Los elementos MUST quedar siempre enteros dentro de la portada.

#### Scenario: Arrastrar
- **WHEN** se arrastra el nombre del partido hacia arriba a la izquierda
- **THEN** queda donde se suelta y se ve así en la vista previa y en el vídeo

#### Scenario: Guías de centrado
- **WHEN** se suelta un elemento cerca del centro horizontal o vertical de la portada
- **THEN** queda centrado en ese eje y se ve la guía mientras se arrastra

#### Scenario: Fuera de la portada
- **WHEN** se arrastra un elemento más allá del borde
- **THEN** se queda pegado al borde, entero

#### Scenario: Texto que no cabe
- **WHEN** un texto no cabe en el ancho de su elemento
- **THEN** se reduce hasta caber, sin cortarse

### Requirement: Elementos añadidos
El sistema MUST permitir añadir a la portada textos libres e imágenes propias en PNG, JPEG, WebP o SVG, con la misma validación y la misma protección del SVG que los escudos, y quitarlos. Los añadidos MUST poderse mover y ajustar como los demás.

#### Scenario: Cartel del torneo
- **WHEN** se añade la imagen del cartel del torneo
- **THEN** aparece en la portada, se puede mover y cambiar de tamaño sin deformarse, y se exporta con el proyecto

#### Scenario: Texto libre
- **WHEN** se añade el texto «Jornada 12»
- **THEN** aparece con la tipografía del diseño y se puede mover, cambiar de tamaño y de color

#### Scenario: Imagen no válida
- **WHEN** se añade un archivo que no es una imagen admitida o pasa de 10 MB
- **THEN** se rechaza y se explica el motivo

### Requirement: Orden de las capas
Los elementos MUST dibujarse en un orden que se pueda cambiar con «Traer delante» y «Enviar atrás».

#### Scenario: Texto sobre una imagen
- **WHEN** un texto y una imagen se solapan y se trae el texto delante
- **THEN** el texto se ve encima de la imagen

### Requirement: Plantillas
El sistema MUST ofrecer las plantillas «Clásica», «Cara a cara» y «Franja inferior». Elegir una MUST recolocar los elementos propios de la portada y conservar los añadidos. «Restablecer» MUST volver a la plantilla elegida sin quitar los añadidos.

#### Scenario: Proyecto existente
- **WHEN** se abre un proyecto creado antes de este cambio
- **THEN** su portada usa «Clásica» y se ve exactamente igual que antes

#### Scenario: Cambiar de plantilla
- **WHEN** se pasa de «Clásica» a «Cara a cara» con el cartel del torneo añadido
- **THEN** los escudos y nombres se colocan a los lados y el cartel sigue donde estaba

#### Scenario: Restablecer
- **WHEN** se han movido varios elementos y se pulsa «Restablecer»
- **THEN** vuelven a su sitio en la plantilla y los añadidos se conservan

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

### Requirement: La vista previa es el editor
La vista previa de la portada MUST ser la misma imagen que saldrá en el vídeo y MUST permitir editarla directamente. Con la portada encima del vídeo, MUST verse sobre un fotograma de la grabación si el proyecto tiene vídeo.

#### Scenario: Comparar
- **WHEN** se compara la portada del vídeo generado con la vista previa
- **THEN** solo difieren en el suavizado de bordes

#### Scenario: Encima del vídeo
- **WHEN** la portada va encima del vídeo y el proyecto tiene vídeo
- **THEN** la vista previa la muestra sobre el fotograma en que empieza

### Requirement: Accesible con teclado
Todos los elementos MUST poderse seleccionar con el tabulador y ajustar sin ratón, y cada acción del editor MUST tener un nombre accesible.

#### Scenario: Sin ratón
- **WHEN** se selecciona la nota con el tabulador y se pulsa la flecha arriba
- **THEN** la nota sube un 0,5 %

### Requirement: Patrocinador en la portada
«Añadir» en el editor de la portada MUST ofrecer también un patrocinador de la biblioteca, que se añade como imagen con su logo y se mueve y ajusta como los demás elementos; si no estaba entre los patrocinadores del proyecto, MUST añadirse a ellos. Si la biblioteca está vacía, «Añadir patrocinador» MUST llevar a la pestaña «Patrocinadores» del proyecto.

#### Scenario: Patrocinador principal en la portada
- **WHEN** se añade a la portada el patrocinador «Panadería Goxua» desde la biblioteca
- **THEN** su logo aparece en la portada y el patrocinador figura en los del proyecto

#### Scenario: Biblioteca vacía
- **WHEN** la biblioteca no tiene patrocinadores y se pulsa «Añadir patrocinador»
- **THEN** se abre la pestaña «Patrocinadores» del proyecto, sin diálogo

### Requirement: Plantilla y Restablecer en una línea
En el recuadro «Portada», «Plantilla» y «Restablecer» MUST ir en la misma fila, el botón a continuación del desplegable, sin una raya que los separe. El desplegable de «Plantilla» MUST mostrar un borde del color de acento, como los campos de texto, y se MUST NOT dar ese borde a otros desplegables.

#### Scenario: Una sola línea
- **WHEN** se abre el recuadro «Portada» con espacio suficiente
- **THEN** «Plantilla», su desplegable y «Restablecer» están en la misma línea y no hay raya entre ellos

#### Scenario: Sin espacio
- **WHEN** el ancho no basta para los tres
- **THEN** «Restablecer» pasa a la línea siguiente sin raya intermedia

#### Scenario: Borde del desplegable
- **WHEN** se mira el desplegable de «Plantilla»
- **THEN** tiene un borde de color de acento que muestra su tamaño, y el de «Fondo» no lo tiene

#### Scenario: Restablecer
- **WHEN** se pulsa «Restablecer»
- **THEN** la portada vuelve al estado de la plantilla elegida, como hasta ahora

### Requirement: Personalizar elementos
El apartado donde se elige un elemento de la portada y se ajustan su tamaño, alineación, color, opacidad, tipografía y capa MUST llamarse «Personalizar elementos».

#### Scenario: Seleccionar en la vista previa
- **WHEN** se pulsa el nombre del partido en la vista previa de la portada
- **THEN** se despliega «Personalizar elementos» con ese elemento elegido
