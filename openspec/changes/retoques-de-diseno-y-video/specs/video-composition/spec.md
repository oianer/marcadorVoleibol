# Spec Delta

## ADDED Requirements

### Requirement: Carpeta de destino como una fila normal
En «Vídeo», «Carpeta de destino» MUST mostrarse con el mismo formato de etiqueta que el resto de las filas de «Vídeo con marcador» («Nombre del vídeo», «Calidad»), con la ruta de la carpeta a continuación y el botón «Cambiar carpeta…» después. Cuando no se ha elegido carpeta, MUST mostrarse «La del vídeo.» en lugar de la ruta.

#### Scenario: Etiqueta, ruta y botón
- **WHEN** se abre «Vídeo» con una carpeta de destino elegida
- **THEN** «Carpeta de destino» tiene el mismo tamaño y color que «Nombre del vídeo», seguida de la ruta y de «Cambiar carpeta…»

#### Scenario: Sin carpeta elegida
- **WHEN** no se ha elegido carpeta de destino
- **THEN** la ruta muestra «La del vídeo.»

#### Scenario: Ruta larga
- **WHEN** la ruta no cabe en la línea
- **THEN** la ruta y el botón pasan a la línea siguiente sin perder la etiqueta
