# Spec Delta

## MODIFIED Requirements

### Requirement: Opciones de inicio de set
El panel MUST ofrecer empezar el set desde 0-0 y, si en el estado inicial se ha indicado otro marcador de partida, también y destacado desde él. En la línea del destacado MUST ofrecer, más discreto, «Modificar los puntos de partida», que despliega el marcador inicial y los tiempos muertos ya pedidos; antes del primer set, en su lugar, «El vídeo no comienza con el principio del partido». En todos los casos se elige quién saca. MUST NOT pedir las reglas, que se definen en el formato del partido.

#### Scenario: Desde cero
- **WHEN** no se ha indicado otro marcador y se pulsa «Empezar el set 1 desde 0-0»
- **THEN** el set empieza 0-0 con las reglas definidas para él

#### Scenario: Vídeo empezado
- **WHEN** en el estado inicial se ha indicado 13-10
- **THEN** se ve 13-10 y se ofrecen «Empezar el set 1 desde 0-0» y, destacado, «Empezar el set 1 desde 13-10»

#### Scenario: Modificar los puntos de partida
- **WHEN** en el set 2 se pulsa «Modificar los puntos de partida», se indica 12-9 y un tiempo muerto de A y se confirma
- **THEN** el set empieza 12-9 y a A le queda un tiempo muerto menos

### Requirement: Coherencia con el estado inicial
El marcador, los tiempos muertos ya pedidos y el saque con los que empieza el primer set MUST quedar también en el estado inicial del proyecto. Si el marcador difiere del indicado allí, MUST avisarlo y pedir confirmación antes de empezar.

#### Scenario: Distinto de lo indicado
- **WHEN** en el estado inicial se ha indicado 13-10 y se pulsa «Empezar el set 1 desde 0-0»
- **THEN** se avisa de la diferencia y, al confirmar, el set empieza 0-0 y el estado inicial indica 0-0

#### Scenario: Marcador no indicado antes
- **WHEN** el primer set se empieza 5-3 desde «El vídeo no comienza con el principio del partido»
- **THEN** el estado inicial indica 5-3

## ADDED Requirements

### Requirement: Vídeo empezado a mitad del partido
Antes del primer set, «El vídeo no comienza con el principio del partido» MUST desplegar en el panel de inicio de set el estado inicial completo: set en que empieza, quién saca, marcador inicial, tiempos muertos ya pedidos y sets anteriores, con sus resultados o solo cuántos ganó cada equipo. Cada cambio válido MUST guardarse al momento y actualizar el set propuesto; si falta un dato o no es válido, el aviso MUST aparecer al pie y los campos afectados MUST marcarse.

#### Scenario: Desplegar
- **WHEN** en un proyecto sin eventos se pulsa «El vídeo no comienza con el principio del partido»
- **THEN** se ven el set en que empieza, quién saca, el marcador inicial, los tiempos muertos ya pedidos y, si no es el set 1, los sets anteriores

#### Scenario: Empezar en el set 3
- **WHEN** se indica el set 3 con 25-20 y 18-25 en los anteriores y 4-6 de marcador
- **THEN** el panel propone «Empezar el set 3 desde 4-6» y el marcador muestra 1-1 en sets

#### Scenario: Dato no válido
- **WHEN** el resultado del set 2 está vacío
- **THEN** «Completa con números todos los campos.» aparece al pie del panel, los campos del set 2 se marcan y el estado guardado no cambia

#### Scenario: Sets siguientes
- **WHEN** se termina el primer set y se va a empezar el segundo
- **THEN** el panel ofrece «Modificar los puntos de partida» y no «El vídeo no comienza con el principio del partido»
