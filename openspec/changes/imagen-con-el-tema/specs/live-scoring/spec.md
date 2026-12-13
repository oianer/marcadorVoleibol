# Spec Delta

## ADDED Requirements

### Requirement: Tema de la imagen compartida
«Compartir imagen» MUST generar la imagen con el tema de la ventana desde la que se abre «Compartir»: en claro si la ventana está en modo claro y en oscuro si está en modo oscuro. El PDF MUST seguir siendo en blanco.

#### Scenario: Compartir desde el modo claro
- **WHEN** con la pantalla en modo claro se abre «Compartir» y se elige «Compartir imagen»
- **THEN** la imagen tiene el fondo y la tarjeta claros y el texto oscuro

#### Scenario: Compartir desde el modo oscuro
- **WHEN** con la pantalla en modo oscuro se abre «Compartir» y se elige «Compartir imagen»
- **THEN** la imagen tiene el fondo negro y la tarjeta oscura con el texto claro

#### Scenario: Mismo contenido en los dos temas
- **WHEN** se comparte la imagen en claro y en oscuro
- **THEN** los dos llevan los mismos datos y los recuadros de cada equipo conservan su color
