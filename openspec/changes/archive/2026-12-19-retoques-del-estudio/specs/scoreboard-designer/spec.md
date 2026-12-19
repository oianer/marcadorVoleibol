# Spec Delta

## MODIFIED Requirements

### Requirement: Inicio y fin del marcador
El sistema MUST permitir elegir si el marcador aparece al comenzar el vídeo o con el primer inicio de set, y si desaparece al acabar el vídeo (por defecto) o en un tiempo dado. En un proyecto nuevo MUST aparecer al comenzar el vídeo; los proyectos ya creados MUST conservar lo que tenían. La sección MUST NOT explicar con un texto cuándo aparece y desaparece, salvo para avisar de que no llegará a verse.

#### Scenario: Por defecto
- **WHEN** se crea un proyecto y no se cambia nada
- **THEN** está elegido «Al comenzar el vídeo» y el marcador se ve desde 00:00 hasta el final

#### Scenario: Proyecto anterior
- **WHEN** se abre un proyecto guardado con «Con el primer inicio de set»
- **THEN** sigue elegido y el marcador aparece con el primer inicio de set

#### Scenario: No llegará a verse
- **WHEN** el marcador desaparece antes de aparecer
- **THEN** se avisa con ⚠ de que no llegará a verse

## ADDED Requirements

### Requirement: Colores generales anidados
En «Apariencia», los colores generales MUST ir anidados bajo el interruptor «Usar los colores de cada equipo», antes de la tipografía y del acabado. Con el interruptor desactivado MUST verse «Principal», «Secundario», «Fondo» y «Texto»; activado, solo «Fondo» y «Texto», que siguen usándose en la caja del marcador y en la presentación. Ocultar un color MUST NOT cambiar su valor.

#### Scenario: Colores de cada equipo
- **WHEN** está activado «Usar los colores de cada equipo»
- **THEN** bajo el interruptor solo se ven «Fondo» y «Texto», y después «Tipografía» y «Acabado»

#### Scenario: Colores generales
- **WHEN** se desactiva el interruptor
- **THEN** aparecen bajo él los cuatro colores, con los valores que tenían

### Requirement: Diseño sin textos de ayuda
«Diseño» MUST NOT mostrar textos explicativos al pie de «Apariencia» ni de «Posición y escala».

#### Scenario: Pies de grupo
- **WHEN** se abre «Diseño»
- **THEN** no aparecen los textos sobre los colores y el acabado televisivo ni sobre arrastrar el marcador, y arrastrarlo sigue funcionando
