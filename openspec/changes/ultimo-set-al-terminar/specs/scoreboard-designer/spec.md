# Spec Delta

## MODIFIED Requirements

### Requirement: Resultados que se muestran
Con la opción activada, el marcador MUST mostrar los puntos de ambos equipos en cada set terminado antes del actual, en orden de juego y, terminado el partido, también los del último. Un set MUST pasar a esa lista cuando empieza el siguiente o, si decide el partido, en cuanto se gana, y MUST proceder de los resultados indicados como estado inicial o de los eventos del proyecto.

#### Scenario: Proyecto que empieza en el 2.º set
- **WHEN** en Sets se indica que empieza en el set 2 y que el 1.º quedó 25-21
- **THEN** el marcador muestra 25-21 desde que aparece

#### Scenario: Varios sets en el mismo vídeo
- **WHEN** el 1.º termina 25-21 y se registra el inicio del 2.º
- **THEN** desde ese instante se ve 25-21 junto al marcador del 2.º

#### Scenario: Set recién ganado
- **WHEN** se anota el punto que gana un set que no decide el partido y aún no ha empezado el siguiente
- **THEN** ese resultado se ve solo como puntuación actual, sin repetirse en los anteriores

#### Scenario: Corregir un set anterior
- **WHEN** se edita un evento y el 1.º queda 26-24 en lugar de 25-21
- **THEN** los sets siguientes muestran 26-24

#### Scenario: Solo se sabe quién ganó
- **WHEN** en Sets se eligió «Solo cuántos ganó cada equipo»
- **THEN** esos sets no aparecen, sí los que terminen después en el proyecto, y el diseñador avisa de que faltan sus resultados

#### Scenario: Primer set o set sin terminar
- **WHEN** no hay ningún set anterior ganado
- **THEN** no se muestra nada ni queda ningún hueco visible dentro del marcador

### Requirement: Marcador al terminar el partido
Desde el evento con el que un equipo gana los sets necesarios para llevarse el partido, y hasta que el marcador desaparece, el sistema MUST mostrar los sets ganados de ambos equipos, incluido el que acaba de terminar. Si la opción de sets anteriores está activada, el resultado del último set MUST pasar a verse como el de los demás y la puntuación actual MUST ocultarse. Los demás elementos MUST seguir visibles u ocultos según el diseño.

#### Scenario: Último punto
- **WHEN** en un partido al mejor de 5, con 2-1 en sets, el equipo A gana el 4.º por 25-18
- **THEN** desde ese punto el marcador muestra 3 y 1 en sets, sin esperar a que se registre el final del set

#### Scenario: Con sets anteriores
- **WHEN** termina el partido con la opción de sets anteriores activada
- **THEN** se ven los resultados de todos los sets con el mismo formato, el último incluido, y no se ve la puntuación en grande

#### Scenario: Sin sets anteriores
- **WHEN** termina el partido con esa opción desactivada
- **THEN** no se muestra ningún resultado anterior y la puntuación actual sigue según el diseño

#### Scenario: Set que no decide el partido
- **WHEN** un equipo gana un set y aún no ha ganado el partido
- **THEN** el marcador no cambia más que como hasta ahora

#### Scenario: El marcador crece
- **WHEN** los sets estaban ocultos y el marcador está junto al borde derecho
- **THEN** al aparecer, su borde derecho no se mueve y sus letras conservan el tamaño

#### Scenario: Corrección
- **WHEN** se corrige el marcador y el partido deja de estar ganado
- **THEN** desde la corrección vuelve a verse según el diseño, con la puntuación en su sitio y sin letrero

## ADDED Requirements

### Requirement: Último set como los demás
Terminado el partido con la opción de sets anteriores activada, el resultado del último set MUST ir a continuación de los demás, con su mismo tamaño de letra, recuadro del ganador y atenuación del perdedor. Los resultados que ya se veían, los nombres y los escudos MUST conservar su tamaño, y el marcador, los bordes junto a los que está colocado.

#### Scenario: Apilado
- **WHEN** A gana el 4.º y el partido por 25-18, tras 25-21, 22-25 y 25-19
- **THEN** la fila de A muestra 25, 22, 25 y 25, la de B 21, 25, 19 y 18, en columnas iguales, con el último 25 en un recuadro con los colores de A y el 18 atenuado

#### Scenario: Horizontal
- **WHEN** termina así el partido con el formato horizontal
- **THEN** la franja inferior muestra las cuatro parejas, la última 25-18, y sobre ella quedan los equipos y sus sets ganados

#### Scenario: Cinco sets en el horizontal
- **WHEN** el partido termina en el 5.º set
- **THEN** las cinco parejas caben en la franja, del mismo tamaño que tenían las cuatro anteriores

#### Scenario: Puntuación oculta en el diseño
- **WHEN** el diseño oculta las puntuaciones y muestra los sets anteriores
- **THEN** al terminar el partido se añade igualmente el resultado del último set

#### Scenario: Marcas bajo los puntos
- **WHEN** las marcas de tiempos muertos iban bajo los puntos y termina el partido
- **THEN** se ven bajo los sets ganados

#### Scenario: Vídeo del último set sin resultados anteriores
- **WHEN** en Sets solo se indicó cuántos ganó cada equipo y termina el partido
- **THEN** se ve solo el resultado del último set, con ese formato
