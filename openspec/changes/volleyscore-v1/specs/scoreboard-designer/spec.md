# Spec Delta

## Purpose

Personalizar el aspecto del marcador y comprobar, antes de generar el vídeo, cómo se verá exactamente.

## ADDED Requirements

### Requirement: Dos formatos
El sistema MUST ofrecer un marcador horizontal de estilo televisivo y otro compacto.

#### Scenario: Cambiar de formato
- **WHEN** el usuario elige el compacto
- **THEN** la vista previa lo muestra con los mismos equipos y marcador

### Requirement: Elementos visibles
El sistema MUST permitir mostrar u ocultar por separado el nombre y escudo de cada equipo, las puntuaciones, los sets ganados y el saque.

#### Scenario: Ocultar
- **WHEN** el usuario oculta los sets ganados
- **THEN** desaparecen y el marcador se reajusta sin dejar hueco

### Requirement: Apariencia
El sistema MUST permitir configurar colores principal, secundario, de fondo y de texto, usar o no los de cada equipo, tipografía de una lista incluida, tamaños de números, nombres y escudos, opacidad, bordes, radios y separación.

#### Scenario: Colores de equipo
- **WHEN** está activo el uso de los colores de equipo
- **THEN** cada zona de equipo usa los suyos en vez de los generales

#### Scenario: Nombre largo
- **WHEN** un nombre no cabe en su espacio
- **THEN** se reduce hasta caber, sin cortarse ni solaparse

### Requirement: Posición y escala
El sistema MUST permitir configurar posición, escala y márgenes, y mantener las proporciones en cualquier resolución.

#### Scenario: Resoluciones 16:9
- **WHEN** el mismo diseño se ve a 1280x720, 1920x1080 y 3840x2160
- **THEN** ocupa la misma proporción y posición

#### Scenario: Demasiado ancho
- **WHEN** el marcador no cabe entre los márgenes
- **THEN** se reduce proporcionalmente hasta caber

### Requirement: Vista previa
El sistema MUST mostrar una vista previa con datos del proyecto, actualizada al instante con cada cambio, a 1280x720, 1920x1080 y 3840x2160.

#### Scenario: Cambiar una propiedad
- **WHEN** el usuario cambia un color
- **THEN** la vista previa lo refleja de inmediato

#### Scenario: Momento del partido
- **WHEN** el usuario elige un evento de la cronología
- **THEN** la vista previa muestra el marcador de ese momento

### Requirement: Inicio y fin del marcador
El sistema MUST permitir elegir si el marcador aparece al comenzar el vídeo o con el primer inicio de set (por defecto), y si desaparece al acabar el vídeo (por defecto) o en un tiempo dado.

#### Scenario: Por defecto
- **WHEN** el primer set empieza en 02:10
- **THEN** el marcador aparece en 02:10 y permanece hasta el final

### Requirement: Varios diseños
El sistema MUST permitir guardar varios diseños con nombre en un proyecto, duplicarlos, eliminarlos y elegir cuál se usa.

#### Scenario: Cambiar de diseño
- **WHEN** el usuario elige otro diseño guardado
- **THEN** la vista previa y la exportación usan ese, y el anterior se conserva

#### Scenario: Último diseño
- **WHEN** solo queda un diseño
- **THEN** no se puede eliminar
