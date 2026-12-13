# Spec Delta

## MODIFIED Requirements

### Requirement: Datos para empezar
El sistema MUST permitir crear un partido para anotar con solo el nombre (opcional) y el color de cada equipo, si se juega al mejor de 3, al mejor de 5 o un amistoso, y qué equipo saca primero, y MUST aplicar el resto de reglas por defecto.

#### Scenario: Crear con lo mínimo
- **WHEN** se escriben los dos nombres, se eligen los colores, al mejor de 5 y saca el local
- **THEN** empieza el set 1 con 0-0 y saque del local, a 25 puntos con 2 de diferencia y el quinto a 15

#### Scenario: Amistoso
- **WHEN** se elige «Amistoso»
- **THEN** empieza el set 1 con 0-0, todos los sets a 25 puntos con 2 de diferencia y sin número de sets fijo

#### Scenario: Sin nombres
- **WHEN** se empieza sin escribir el nombre de un equipo
- **THEN** el partido se crea y ese equipo se llama «Local» o «Visitante», según el caso

## ADDED Requirements

### Requirement: Cerrar set en un amistoso
En un amistoso, la pantalla de anotar MUST ofrecer «Cerrar set» con un set en juego y al menos un punto anotado, que pide confirmación con el marcador y, si va empatado, avisa de que se cerrará en empate. Al llegar al objetivo con la diferencia MUST ofrecerse cerrarlo como en los demás partidos.

#### Scenario: Cerrar antes de tiempo
- **WHEN** en un amistoso con 18-15 se pulsa «Cerrar set» y se confirma
- **THEN** el set se cierra a favor del local y se pregunta si el partido ha terminado

#### Scenario: Set empatado
- **WHEN** se acaba el tiempo con 20-20, se pulsa «Cerrar set» y se confirma
- **THEN** el set se cierra 20-20 sin sumar a ningún equipo, aparece así en los parciales y se pregunta si el partido ha terminado

### Requirement: Pregunta de fin del partido
Al cerrar un set de un amistoso, el sistema MUST preguntar «¿Partido terminado?» con «No» y «Sí». «No» MUST dejar el descanso y el siguiente set como en los demás partidos; «Sí» MUST terminar el partido. En el descanso MUST haber «Terminar partido», con confirmación. «Deshacer» tras terminar MUST volver al descanso.

#### Scenario: Seguir jugando
- **WHEN** se contesta «No»
- **THEN** se muestra el siguiente set a 0-0, que empieza al elegir quién saca o al anotar su primer punto

#### Scenario: Terminar
- **WHEN** se contesta «Sí» con 3-1 en sets
- **THEN** aparece la ventana de fin de partido con el local primero, «3» y «1»

#### Scenario: Deshacer el fin
- **WHEN** con la ventana de fin a la vista se pulsa «Deshacer»
- **THEN** la ventana desaparece y se vuelve al descanso

### Requirement: Amistoso empatado
Si un amistoso termina con los mismos sets, la ventana de fin, el título, el resumen, las estadísticas, la imagen compartida y la lista de partidos anteriores MUST indicar «Empate», con el local primero y cada equipo en su color.

#### Scenario: Empate 2-2
- **WHEN** termina un amistoso con sets 25-20, 22-25, 25-23 y 19-25
- **THEN** la ventana muestra «Empate», el recuadro del local con «2» y el del visitante con «2», y debajo «25-20 / 22-25 / 25-23 / 19-25»

#### Scenario: Compartir
- **WHEN** se comparte el resultado de ese partido
- **THEN** la imagen y el texto dicen «Empate» y no nombran ganador
