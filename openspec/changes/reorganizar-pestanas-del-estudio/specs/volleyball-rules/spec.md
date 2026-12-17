# Spec Delta

## MODIFIED Requirements

### Requirement: Reglas de cada set
El sistema MUST permitir configurar el objetivo de puntos y la diferencia mínima de los sets, con 25 y 2 por defecto, y objetivo 15 en el decisivo (tercero al mejor de 3, quinto al mejor de 5). En el estudio MUST indicarse una regla para los sets normales y otro objetivo para el decisivo; la diferencia y los tiempos muertos son los mismos en todos. En un amistoso no hay set decisivo: MUST aplicarse a todos los sets una misma regla, 25 y 2 por defecto.

#### Scenario: Set decisivo
- **WHEN** se inicia el quinto set al mejor de 5
- **THEN** se proponen objetivo 15 y diferencia 2, modificables en el formato del partido

#### Scenario: Quinto set de un amistoso
- **WHEN** se inicia el quinto set de un amistoso sin otras reglas
- **THEN** se propone objetivo 25 y diferencia 2

#### Scenario: Reglas personalizadas
- **WHEN** un set tiene objetivo 21 y diferencia 1 y el marcador llega a 21-20
- **THEN** el set está ganado

#### Scenario: Valores no válidos
- **WHEN** se indica un objetivo o una diferencia menor que 1
- **THEN** se rechaza y se explica

#### Scenario: Sets normales y último
- **WHEN** al mejor de 5 se indican 21 puntos por set normal y 11 en el último
- **THEN** los sets 1 a 4 se juegan a 21 y el 5.º a 11, todos con la misma diferencia y los mismos tiempos muertos

#### Scenario: Proyecto con reglas distintas por set
- **WHEN** se abre un proyecto cuyos sets 1 y 2 tienen objetivos distintos y se cambia la diferencia
- **THEN** «Puntos set normal» mostraba el objetivo del set 1 y, al guardar, todos los sets normales lo toman

## ADDED Requirements

### Requirement: Formato con reglas oficiales
En «Partido», el recuadro «Formato» MUST reunir el selector de formato y, debajo, el interruptor «Según reglas oficiales», marcado por defecto, con un texto discreto de esas reglas. Marcado, el partido usa las reglas oficiales del formato y no se ve ningún campo de reglas.

#### Scenario: Proyecto nuevo al mejor de 5
- **WHEN** se abre «Partido» en un proyecto nuevo
- **THEN** «Según reglas oficiales» está marcado y debajo se lee «Sets a 25 puntos, salvo el último, a 15, siempre con diferencia de 2. Dos tiempos muertos por set y equipo.»

#### Scenario: Amistoso
- **WHEN** el formato es amistoso y «Según reglas oficiales» está marcado
- **THEN** el texto dice que los sets son a 25 con 2 de diferencia, que el partido termina cuando se indique y que hay dos tiempos muertos por set y equipo

#### Scenario: Proyecto con otras reglas
- **WHEN** se abre un proyecto cuyo último set es a 25 o que juega todos los sets
- **THEN** «Según reglas oficiales» aparece desmarcado y se ven sus valores

### Requirement: Otras reglas en el formato
Al desmarcar «Según reglas oficiales» MUST desaparecer el texto y aparecer, en el mismo recuadro, «Jugar todos los sets» (desmarcado), «Puntos set normal» (25), «Puntos último set» (15), «Diferencia puntos para ganar set» (2) y «Número tiempos muertos» (2). En un amistoso MUST NOT aparecer «Jugar todos los sets» ni «Puntos último set». Volver a marcarlo MUST restablecer las reglas oficiales.

#### Scenario: Desmarcar
- **WHEN** en un partido al mejor de 3 se desmarca «Según reglas oficiales»
- **THEN** se ven los cinco campos con 25, 15, 2 y 2 y «Jugar todos los sets» desmarcado, y las reglas no cambian hasta tocar alguno

#### Scenario: Amistoso
- **WHEN** en un amistoso se desmarca «Según reglas oficiales»
- **THEN** se ven «Puntos set normal», «Diferencia puntos para ganar set» y «Número tiempos muertos», sin «Jugar todos los sets» ni «Puntos último set»

#### Scenario: Volver a las oficiales
- **WHEN** se vuelve a marcar «Según reglas oficiales» tras poner 21 puntos y «Jugar todos los sets»
- **THEN** los sets vuelven a 25 y el último a 15, con 2 de diferencia y dos tiempos muertos, y deja de jugarse todos los sets

#### Scenario: No se puede volver
- **WHEN** se intenta marcar «Según reglas oficiales» en un partido que ya tiene ganador y juega todos los sets
- **THEN** se rechaza, el interruptor sigue desmarcado y se explica que el partido ya tiene ganador

#### Scenario: Valor no válido
- **WHEN** se escribe 0 en «Diferencia puntos para ganar set»
- **THEN** el aviso aparece al pie del recuadro «Formato», el campo se marca y las reglas guardadas no cambian

### Requirement: Sin pausas en el formato del estudio
El recuadro «Formato» del estudio MUST NOT pedir la duración de los tiempos muertos ni el tiempo entre sets: el vídeo no los usa.

#### Scenario: Campos del formato
- **WHEN** se desmarca «Según reglas oficiales»
- **THEN** no hay campos de duración del tiempo muerto ni de tiempo entre sets

## REMOVED Requirements

### Requirement: Opciones plegadas de los sets
**Reason**: La pantalla «Sets» desaparece. Las reglas pasan al recuadro «Formato» de «Partido» y el estado inicial, al inicio del primer set en «Marcador».
**Migration**: Ver «Formato con reglas oficiales» y «Otras reglas en el formato» en esta capacidad, y «Vídeo empezado a mitad del partido» en `scoring-and-events`.

### Requirement: Opción en la pantalla de sets
**Reason**: «Jugar todos los sets» pasa al recuadro «Formato» de «Partido», entre las otras reglas. Requisito añadido por `jugar-todos-los-sets`: archivar este cambio después.
**Migration**: Ver «Otras reglas en el formato».

### Requirement: Opciones de los sets enmarcadas
**Reason**: La pantalla «Sets» desaparece; el enmarcado de los avisos y de los sets anteriores se conserva en «Formato» y en el inicio del primer set. Requisito añadido por `retoques-del-estudio`: archivar este cambio después.
**Migration**: Ver «Otras reglas en el formato» y, en `scoring-and-events`, «Vídeo empezado a mitad del partido».
