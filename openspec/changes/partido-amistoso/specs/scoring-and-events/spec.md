# Spec Delta

## MODIFIED Requirements

### Requirement: Eventos registrados
El sistema MUST registrar inicio de set, punto, tiempo muerto, cambio manual de saque, corrección, final de set y, en un amistoso, fin del partido, cada uno con identificador único, tipo, equipo si procede, tiempo de vídeo, fecha de registro y los datos para reconstruir el estado. Los tiempos muertos MUST poder editarse, insertarse, buscarse y eliminarse como los demás.

#### Scenario: Partido registrado
- **WHEN** se juega un set con un tiempo muerto, un cambio manual de saque y una corrección
- **THEN** la cronología contiene todos esos eventos, incluidos inicio y final

#### Scenario: Insertar uno de más
- **WHEN** en la cronología se inserta un tercer tiempo muerto de un equipo con máximo 2
- **THEN** se señala el que sobra según el orden de la lista y no cuenta

#### Scenario: Fin de un amistoso
- **WHEN** se termina un amistoso
- **THEN** la cronología muestra «Fin del partido» tras el final del último set, y eliminarlo vuelve a dejar el partido en el descanso

#### Scenario: Fin del partido fuera de sitio
- **WHEN** un «Fin del partido» queda en mitad de un set o en un partido al mejor de 3 o de 5
- **THEN** se señala y no tiene efecto

## ADDED Requirements

### Requirement: Finalizar un set y el partido en un amistoso
En el panel del estudio, en un amistoso, «Finalizar set» MUST estar disponible con un set en juego y al menos un punto anotado; con empate MUST avisar de que el set se cerrará sin ganador. Al finalizar un set de un amistoso MUST preguntarse «¿Partido terminado?» con «No» y «Sí»; «Sí» MUST registrar el fin del partido con el mismo momento del vídeo. En el descanso entre sets de un amistoso MUST haber «Terminar partido», que pide confirmación.

#### Scenario: Finalizar con ventaja
- **WHEN** en un amistoso con 22-19 se pulsa «Finalizar set» y se contesta «No»
- **THEN** el set se cierra a favor del local y se queda en el descanso, listo para el siguiente

#### Scenario: Finalizar con empate
- **WHEN** en un amistoso con 20-20 se pulsa «Finalizar set» y se confirma
- **THEN** el set se cierra 20-20 sin sumar a ningún equipo

#### Scenario: Contestar Sí
- **WHEN** tras finalizar el set se contesta «Sí»
- **THEN** el partido queda terminado y el marcador del vídeo pasa al de partido terminado desde ese momento

#### Scenario: Terminar desde el descanso
- **WHEN** se contestó «No» y en el descanso se pulsa «Terminar partido» y se confirma
- **THEN** el partido queda terminado
