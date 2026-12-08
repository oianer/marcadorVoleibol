# Spec Delta

## ADDED Requirements

### Requirement: Opción de sets anteriores
El sistema MUST permitir elegir en cada diseño si se muestra el resultado de los sets anteriores. MUST estar desactivada por defecto y ser independiente de los sets ganados y de los demás elementos.

#### Scenario: Diseño que ya existía
- **WHEN** se abre un proyecto o se importa un paquete creado sin esta opción
- **THEN** aparece desactivada y el marcador se ve igual que antes

#### Scenario: Activarla
- **WHEN** el usuario la activa estando en el 2.º set
- **THEN** la vista previa, el reproductor y el vídeo muestran el resultado del 1.º

#### Scenario: Conservarla
- **WHEN** se exporta e importa un proyecto con la opción activada
- **THEN** sigue activada

### Requirement: Resultados que se muestran
Con la opción activada, el marcador MUST mostrar los puntos de ambos equipos en cada set terminado antes del actual, en orden de juego. Un set MUST pasar a esa lista cuando empieza el siguiente, y MUST proceder de los resultados indicados como estado inicial o de los eventos del proyecto.

#### Scenario: Proyecto que empieza en el 2.º set
- **WHEN** en Sets se indica que empieza en el set 2 y que el 1.º quedó 25-21
- **THEN** el marcador muestra 25-21 desde que aparece

#### Scenario: Varios sets en el mismo vídeo
- **WHEN** el 1.º termina 25-21 y se registra el inicio del 2.º
- **THEN** desde ese instante se ve 25-21 junto al marcador del 2.º

#### Scenario: Set recién ganado
- **WHEN** se anota el punto que gana el set y aún no ha empezado el siguiente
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

### Requirement: Ganador resaltado
En cada resultado anterior, los puntos del ganador MUST ir en un recuadro con los colores de su equipo, o los generales si no se usan los de equipo, y los del perdedor sin recuadro y atenuados, de modo que se distingan sin depender solo del color.

#### Scenario: Gana A
- **WHEN** el 1.º quedó 25-21 a favor del equipo A
- **THEN** el 25 va en un recuadro con los colores de A y el 21 atenuado

#### Scenario: Mismos colores
- **WHEN** los dos equipos tienen los mismos colores o no se usan los de equipo
- **THEN** el ganador sigue distinguiéndose por el recuadro y la atenuación del otro

### Requirement: Disposición según el formato
En el apilado, cada set anterior MUST ser una columna con A arriba y B abajo, entre los sets ganados y los puntos actuales, con cifras menores que estos. En el horizontal MUST ser una pareja «A-B» en una franja bajo el marcador, sin ensancharlo. En los dos MUST quedar dentro de su fondo y su borde.

#### Scenario: Apilado en el 3.er set
- **WHEN** los anteriores quedaron 25-21 y 22-25
- **THEN** la fila de A muestra 25 y 22, y la de B 21 y 25, alineados por columnas

#### Scenario: Horizontal en el 5.º set
- **WHEN** hay cuatro sets anteriores
- **THEN** las cuatro parejas caben bajo el marcador, reduciendo su letra si hace falta

### Requirement: Crecimiento del marcador
Al añadirse un resultado, el marcador MUST conservar su tamaño de letra y los bordes junto a los que está colocado, creciendo hacia el interior del vídeo, o por igual a ambos lados si está centrado. El letrero de tiempo muerto MUST seguir pegado a él.

#### Scenario: Apilado a la derecha
- **WHEN** el apilado está junto al borde derecho y empieza un set nuevo
- **THEN** gana una columna hacia la izquierda y su borde derecho no se mueve

#### Scenario: Horizontal abajo
- **WHEN** el horizontal está junto al borde inferior y aparece el primer resultado
- **THEN** su borde inferior no se mueve y el marcador crece hacia arriba

#### Scenario: Arrastrar
- **WHEN** el usuario arrastra el marcador en un momento con menos sets que el último del vídeo
- **THEN** se mueve lo que ve, y las distancias son las de su borde visible
