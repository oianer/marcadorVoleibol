# Spec Delta

## ADDED Requirements

### Requirement: Partidos terminados en «Partidos anteriores»
En «Partidos anteriores», un partido terminado MUST mostrar su nombre y, en lugar de «Continuar», su resultado en sets con los colores de los equipos, que MUST abrir el historial del partido. Su botón de compartir MUST compartir el enlace del historial; el de descargar MUST seguir guardando el archivo del partido. «Eliminar» MUST borrar el partido de la nube y del dispositivo, con confirmación que lo diga; sin conexión MUST NOT borrar nada y MUST avisar. Si el dispositivo ya no tiene el control, MUST borrarlo solo del dispositivo y la confirmación MUST decirlo.

#### Scenario: Abrir el historial
- **WHEN** se pulsa el resultado «3-1» de un partido terminado
- **THEN** se abre su ventana de fin de partido

#### Scenario: Compartir el enlace
- **WHEN** se pulsa compartir en un partido terminado
- **THEN** se comparte el enlace de su historial, no el archivo

#### Scenario: Eliminar
- **WHEN** se elimina un partido y se confirma, con conexión
- **THEN** desaparece de la lista y su enlace ya no lo muestra

#### Scenario: Eliminar sin conexión
- **WHEN** se intenta eliminar un partido sin conexión
- **THEN** se avisa de que hace falta conexión y el partido sigue en la lista

#### Scenario: Partido a medias
- **WHEN** el partido no ha terminado
- **THEN** sigue mostrando «Continuar»
