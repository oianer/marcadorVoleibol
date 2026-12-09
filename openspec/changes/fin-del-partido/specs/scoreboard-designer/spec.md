# Spec Delta

## MODIFIED Requirements

### Requirement: Elementos visibles
El sistema MUST permitir mostrar u ocultar por separado el nombre y escudo de cada equipo, las puntuaciones, los sets ganados, el saque, las marcas de tiempos muertos y el aviso de tiempo muerto. Los sets ganados MUST mostrarse siempre una vez terminado el partido.

#### Scenario: Ocultar
- **WHEN** el usuario oculta los sets ganados y el partido no ha terminado
- **THEN** desaparecen y el marcador se reajusta sin dejar hueco

#### Scenario: Ocultos al terminar el partido
- **WHEN** los sets ganados están ocultos y termina el partido
- **THEN** aparecen en su sitio habitual

## ADDED Requirements

### Requirement: Marcador al terminar el partido
Desde el evento con el que un equipo gana los sets necesarios para llevarse el partido, y hasta que el marcador desaparece, el sistema MUST mostrar los sets ganados de ambos equipos, incluido el que acaba de terminar. Los demás elementos, entre ellos el resultado de los sets anteriores, MUST seguir visibles u ocultos según el diseño.

#### Scenario: Último punto
- **WHEN** en un partido al mejor de 5, con 2-1 en sets, el equipo A gana el 4.º por 25-18
- **THEN** desde ese punto el marcador muestra 3 y 1 en sets, sin esperar a que se registre el final del set

#### Scenario: Con sets anteriores
- **WHEN** termina el partido con la opción de sets anteriores activada
- **THEN** se siguen viendo los resultados de los sets anteriores, y el del último como puntuación actual

#### Scenario: Sin sets anteriores
- **WHEN** termina el partido con esa opción desactivada
- **THEN** no se muestra ningún resultado anterior

#### Scenario: Set que no decide el partido
- **WHEN** un equipo gana un set y aún no ha ganado el partido
- **THEN** el marcador no cambia más que como hasta ahora

#### Scenario: El marcador crece
- **WHEN** los sets estaban ocultos y el marcador está junto al borde derecho
- **THEN** al aparecer, su borde derecho no se mueve y sus letras conservan el tamaño

#### Scenario: Corrección
- **WHEN** se corrige el marcador y el partido deja de estar ganado
- **THEN** desde la corrección vuelve a verse según el diseño y sin letrero

### Requirement: Letrero de fin del partido
Mientras se muestra el marcador de partido terminado, el sistema MUST mostrar el letrero «FIN DEL PARTIDO» con el mismo estilo, tamaño y lugar que el de tiempo muerto, y los colores del equipo ganador, o los generales si el diseño no usa los de equipo. MUST mostrarse aunque el aviso de tiempo muerto esté oculto, prevalecer sobre este y no salirse del vídeo.

#### Scenario: Gana B
- **WHEN** el equipo B gana el partido y el marcador está arriba
- **THEN** debajo aparece «FIN DEL PARTIDO» con los colores de B, y sigue hasta que el marcador desaparece

#### Scenario: Marcador abajo
- **WHEN** el marcador está junto al borde inferior
- **THEN** el letrero aparece encima de él, como el de tiempo muerto

#### Scenario: Aviso de tiempo muerto oculto
- **WHEN** el diseño oculta el aviso de tiempo muerto y termina el partido
- **THEN** el letrero de fin del partido se muestra igualmente

#### Scenario: Vídeo del último set
- **WHEN** el proyecto empieza en el 4.º set, en Sets se indica 2-1 a favor de A y A gana el set
- **THEN** se muestra el letrero, aunque los sets anteriores no estén en el proyecto

#### Scenario: Se sigue jugando
- **WHEN** tras terminar el partido se registra el inicio de otro set
- **THEN** el letrero desaparece y no vuelve hasta que ese set termina

#### Scenario: Vista previa
- **WHEN** en la vista previa se elige como momento el punto que gana el partido
- **THEN** se ven los sets ganados y el letrero como saldrán en el vídeo
