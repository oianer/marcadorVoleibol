# video-queue Specification

## Purpose

Permitir ordenar a mano los trabajos pendientes de la cola de vídeos arrastrándolos, con el mismo orden de ejecución que se ve en la lista.

## Requirements

### Requirement: Arrastrar para cambiar el orden
En el panel, los trabajos que esperan MUST poderse arrastrar desde su asa a otro puesto entre los que esperan, con ratón, dedo o lápiz, y MUST generarse en el nuevo orden. El que está en marcha y los terminados MUST NOT poderse arrastrar ni quedar por debajo de uno que espera. «Subir» y «Bajar» MUST seguir disponibles.

#### Scenario: Del último al primero
- **WHEN** se genera el set 1, esperan el 2, el 3, el 4 y el 5, y se arrastra el 5 por encima del 2
- **THEN** al acabar el set 1 se generan el 5, el 2, el 3 y el 4, en ese orden, y se anuncia «pasa al puesto 1»

#### Scenario: Por encima del que está en marcha
- **WHEN** se arrastra un trabajo que espera por encima del que se está generando
- **THEN** la línea de destino no pasa del primer puesto de los que esperan y, al soltarlo, queda el primero de ellos

#### Scenario: El que está en marcha
- **WHEN** se abre el panel con un vídeo generándose
- **THEN** ese vídeo no tiene asa y no se puede arrastrar

#### Scenario: Línea de destino
- **WHEN** se arrastra un trabajo entre otros dos
- **THEN** una línea marca dónde quedará antes de soltarlo

#### Scenario: Cancelar
- **WHEN** durante el arrastre se pulsa `Esc` o se suelta fuera de la lista
- **THEN** el trabajo vuelve a su puesto y el orden no cambia

#### Scenario: Lista larga
- **WHEN** se arrastra un trabajo hasta el borde de la lista visible
- **THEN** la lista se desplaza sola en esa dirección

#### Scenario: Empieza mientras se arrastra
- **WHEN** el trabajo que se arrastra empieza a generarse antes de soltarlo
- **THEN** no se mueve, el orden de los demás no cambia y se avisa de que ya no se puede mover

#### Scenario: Volver a abrir
- **WHEN** se cambia el orden arrastrando, se cierra la aplicación y se vuelve a abrir
- **THEN** la cola en pausa conserva el orden cambiado
