# Spec Delta

## MODIFIED Requirements

### Requirement: Apariencia
El sistema MUST permitir configurar colores principal, secundario, de fondo y de texto, usar o no los de cada equipo, tipografía de una lista incluida, tamaños de números, nombres y escudos, opacidad, bordes, radios, separación y acabado plano o televisivo.

#### Scenario: Colores de equipo
- **WHEN** está activo el uso de los colores de equipo
- **THEN** cada zona de equipo usa los suyos en vez de los generales

#### Scenario: Nombre largo
- **WHEN** un nombre no cabe en su espacio
- **THEN** se reduce hasta caber, sin cortarse ni solaparse

## ADDED Requirements

### Requirement: Acabado televisivo
El acabado televisivo MUST añadir un brillo en la mitad superior de cada placa, un filete interior fino y los nombres en mayúsculas, sin cambiar la tipografía elegida. Los diseños existentes MUST conservar el acabado plano; los nuevos MUST empezar con el televisivo.

#### Scenario: Elegirlo
- **WHEN** el usuario elige el acabado televisivo
- **THEN** la vista previa muestra las placas con brillo y filete y los nombres en mayúsculas, con la misma tipografía

#### Scenario: Proyecto anterior
- **WHEN** se abre un proyecto guardado antes de existir el acabado
- **THEN** su marcador se ve y se genera exactamente igual que antes, con acabado plano
