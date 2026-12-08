# Spec Delta

## MODIFIED Requirements

### Requirement: Dos formatos
El sistema MUST ofrecer un marcador horizontal de estilo televisivo, con un equipo a cada lado, y otro apilado, con un equipo encima del otro.

#### Scenario: Cambiar de formato
- **WHEN** el usuario elige el apilado
- **THEN** la vista previa lo muestra con los mismos equipos y marcador, el equipo A encima del B

### Requirement: Elementos visibles
El sistema MUST permitir mostrar u ocultar por separado el nombre y escudo de cada equipo, las puntuaciones, los sets ganados, el saque, las marcas de tiempos muertos y el aviso de tiempo muerto.

#### Scenario: Ocultar
- **WHEN** el usuario oculta los sets ganados
- **THEN** desaparecen y el marcador se reajusta sin dejar hueco

### Requirement: Posición y escala
El sistema MUST permitir configurar la escala y la posición del marcador: junto a qué borde vertical y horizontal se coloca, o centrado, y a qué distancia de cada uno, en porcentaje del alto y del ancho del vídeo. Cambiar la posición MUST NOT cambiar su tamaño, y el marcador MUST quedar siempre entero dentro del vídeo.

#### Scenario: Desde arriba y desde un lado
- **WHEN** se indica arriba a la derecha, a 5 % desde arriba y 3 % desde la derecha, en un vídeo 1920x1080
- **THEN** el marcador queda a 54 px del borde superior y a 58 px del derecho

#### Scenario: Resoluciones 16:9
- **WHEN** el mismo diseño se ve a 1280x720, 1920x1080 y 3840x2160
- **THEN** ocupa la misma proporción y posición

#### Scenario: Distancia que lo sacaría del vídeo
- **WHEN** la distancia indicada dejaría parte del marcador fuera
- **THEN** se queda pegado al borde contrario, con su tamaño

#### Scenario: Más grande que el vídeo
- **WHEN** con la escala elegida el marcador no cabe en el vídeo
- **THEN** se reduce proporcionalmente hasta caber

### Requirement: Vista previa
El sistema MUST mostrar una vista previa con datos del proyecto, actualizada al instante con cada cambio, a 1280x720, 1920x1080 y 3840x2160, o sobre un fotograma del vídeo abierto, con sus proporciones.

#### Scenario: Cambiar una propiedad
- **WHEN** el usuario cambia un color
- **THEN** la vista previa lo refleja de inmediato

#### Scenario: Momento del partido
- **WHEN** el usuario elige un evento de la cronología
- **THEN** la vista previa muestra el marcador de ese momento

#### Scenario: Sobre el vídeo
- **WHEN** hay un vídeo abierto y el usuario entra en el diseñador
- **THEN** el marcador se ve, y se puede arrastrar, sobre el fotograma en que estaba el vídeo

## ADDED Requirements

### Requirement: Mover arrastrando
El sistema MUST permitir mover el marcador arrastrándolo sobre la vista previa, con ratón o dedo, y con las flechas del teclado, en pasos de 0,5 % o de 5 % con `Mayús`. Los campos de distancia MUST reflejarlo al momento, y viceversa.

#### Scenario: Arrastrar a otro cuadrante
- **WHEN** el usuario arrastra el marcador desde arriba a la izquierda hasta abajo a la derecha
- **THEN** las distancias pasan a medirse desde abajo y desde la derecha

#### Scenario: Centrar
- **WHEN** el usuario suelta el marcador cerca del centro horizontal
- **THEN** queda centrado en horizontal

#### Scenario: Flechas
- **WHEN** el marcador está seleccionado y se pulsa la flecha derecha
- **THEN** se desplaza un 0,5 % a la derecha

### Requirement: Nombre que se muestra
El sistema MUST permitir elegir en cada diseño, en cualquiera de los dos formatos, si de los equipos se muestra el nombre completo, el nombre corto o la abreviatura. Si un equipo no tiene el elegido, se muestra su nombre completo.

#### Scenario: Apilado estrecho
- **WHEN** en el apilado se elige la abreviatura
- **THEN** las dos filas muestran las abreviaturas y el marcador es más estrecho

#### Scenario: Sin nombre corto
- **WHEN** se elige el nombre corto y un equipo no lo tiene
- **THEN** de ese equipo se muestra el nombre completo

### Requirement: Marcas de tiempos muertos
El marcador MUST mostrar junto a cada equipo tantas marcas como tiempos muertos permite el set, encendidas las de los pedidos, en los dos formatos y sin ensancharlo.

#### Scenario: Uno de dos
- **WHEN** con máximo 2 un equipo ha pedido uno
- **THEN** desde ese instante ve una marca encendida y otra apagada

#### Scenario: Set sin tiempos muertos
- **WHEN** el máximo del set es 0
- **THEN** no se muestra ninguna marca

#### Scenario: Cambio de set
- **WHEN** empieza el set siguiente
- **THEN** todas las marcas vuelven a estar apagadas

### Requirement: Aviso de tiempo muerto
Al pedirse un tiempo muerto, el sistema MUST mostrar junto al marcador el letrero «TIEMPO MUERTO» y el nombre del equipo durante 30 segundos, o hasta el siguiente punto, inicio o final de set si llega antes. El letrero MUST NOT mover ni ensanchar el marcador ni salirse del vídeo.

#### Scenario: Pausa completa
- **WHEN** se pide en 12:00 y el siguiente punto es en 12:45
- **THEN** el letrero se ve de 12:00 a 12:30

#### Scenario: El juego se reanuda antes
- **WHEN** se pide en 12:00 y el siguiente punto es en 12:10, porque la grabación se cortó
- **THEN** el letrero desaparece en 12:10

#### Scenario: Dos seguidos
- **WHEN** el equipo A lo pide en 12:00 y el B en 12:20
- **THEN** desde 12:20 el letrero nombra a B y dura hasta 12:50

#### Scenario: Marcador abajo
- **WHEN** el marcador está colocado junto al borde inferior
- **THEN** el letrero aparece encima de él

#### Scenario: Vista previa
- **WHEN** en la vista previa se elige como momento un tiempo muerto
- **THEN** se ven las marcas y el letrero como saldrán en el vídeo
