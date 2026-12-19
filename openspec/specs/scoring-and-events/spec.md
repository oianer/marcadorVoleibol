# scoring-and-events Specification

## Purpose

Registrar con rapidez y sin riesgo lo que ocurre en el partido, con el historial de eventos como única fuente de verdad del marcador.

## Requirements

### Requirement: Panel de control
El panel MUST mostrar marcador, sets ganados, saque y los tiempos muertos que le quedan a cada equipo, y ofrecer botones grandes para sumar un punto a cada equipo, además de pedir un tiempo muerto de cada uno, cambiar el saque, corregir el marcador, deshacer y rehacer. Deshacer, rehacer, cambiar saque y empezar de nuevo MUST verse juntos y centrados, y los de deshacer y rehacer con su icono.

#### Scenario: Sumar punto
- **WHEN** el usuario pulsa el botón del equipo A con un set en juego
- **THEN** se añade un punto de A con el momento del vídeo y se actualizan marcador y saque

#### Scenario: Sin set en juego
- **WHEN** no hay ningún set en juego y el partido no ha terminado
- **THEN** no se pueden pedir tiempos muertos, se indica cómo continuar y sumar un punto empieza el set

#### Scenario: Pedir un tiempo muerto
- **WHEN** el usuario pulsa el tiempo muerto del equipo B con un set en juego
- **THEN** se registra con el momento del vídeo y a B le queda uno menos

#### Scenario: Sin tiempos disponibles
- **WHEN** un equipo no tiene tiempos muertos disponibles
- **THEN** su botón está desactivado

### Requirement: Registro con teclado
El sistema MUST permitir registrar un punto sin ratón, con una tecla por equipo.

#### Scenario: Punto
- **WHEN** con un set en juego se pulsa la tecla del equipo B
- **THEN** se registra un punto de B

#### Scenario: Después de pulsar un botón con el ratón
- **WHEN** se suma un punto con el ratón y se pulsa `Espacio`
- **THEN** el vídeo se reproduce o se pausa y no se suma otro punto

### Requirement: Inicio de set con un punto
Sin set en juego, sumar un punto, con su botón o su tecla, MUST empezar el set propuesto en el momento del vídeo y contar ese punto, en una sola acción que se deshace entera.

#### Scenario: Con un punto
- **WHEN** no hay set en juego y se suma un punto de A
- **THEN** empieza el set en el momento del vídeo y A tiene un punto más que al empezar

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

### Requirement: Atajos configurables
El sistema MUST permitir cambiar los atajos de punto A, punto B, tiempo muerto A, tiempo muerto B, deshacer, rehacer y cambiar saque, y conservarlos en el equipo. Los de tiempo muerto son `Q` (A) y `W` (B) por defecto.

#### Scenario: Conflicto
- **WHEN** se asigna a una acción una tecla ya usada por otra o necesaria para escribir tiempos
- **THEN** se rechaza y se indica el conflicto

#### Scenario: Escribir en un campo
- **WHEN** el usuario escribe en un campo
- **THEN** los atajos no modifican el marcador

#### Scenario: Atajos personalizados anteriores
- **WHEN** el usuario tenía atajos guardados, uno de ellos en `Q`, antes de existir los tiempos muertos
- **THEN** conserva los suyos y el tiempo muerto de A queda sin tecla hasta que le asigne una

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

### Requirement: Fuente de verdad
El marcador MUST obtenerse siempre de la configuración inicial y la lista ordenada de eventos, y recalcularse al cambiar cualquiera de ellos.

#### Scenario: Eliminar un punto intermedio
- **WHEN** se elimina un punto de A en mitad del set
- **THEN** se recalculan marcador, saque y sets de todos los eventos posteriores

### Requirement: Corrección de marcador
El sistema MUST permitir fijar el marcador del set en un valor concreto mediante un evento, sin borrar el historial.

#### Scenario: Corregir
- **WHEN** el marcador es 10-8 y el usuario lo corrige a 9-9
- **THEN** pasa a 9-9 desde ese evento y los anteriores se conservan

### Requirement: Deshacer y rehacer
El sistema MUST permitir deshacer y rehacer, durante la sesión, cualquier cambio en los eventos, incluidas ediciones y eliminaciones.

#### Scenario: Deshacer un cambio de saque
- **WHEN** el usuario cambia el saque y deshace
- **THEN** el saque vuelve al equipo anterior, y rehacer lo cambia de nuevo

#### Scenario: Deshacer el punto final
- **WHEN** se deshace el punto que cerró un set
- **THEN** en una sola acción el set vuelve a estar en juego y se restauran los sets ganados

#### Scenario: Acción nueva tras deshacer
- **WHEN** se registra una acción nueva después de deshacer
- **THEN** ya no se puede rehacer lo deshecho

### Requirement: Empezar de nuevo
El panel MUST ofrecer empezar de nuevo la anotación: tras confirmar, indicando cuántos eventos se borran, MUST vaciar la cronología, y MUST conservar equipos, sets, diseños, portada y vídeo elegido. Se MUST poder deshacer como cualquier otro cambio en los eventos.

#### Scenario: Empezar de nuevo
- **WHEN** con un set en juego, 5-3 y un tiempo muerto de A, el usuario pulsa «Empezar de nuevo» y confirma
- **THEN** la cronología queda vacía, no hay set en juego, se propone el set inicial y, al empezarlo, A tiene todos sus tiempos muertos

#### Scenario: Cancelar
- **WHEN** el usuario pulsa «Empezar de nuevo» y cancela
- **THEN** no cambia nada

#### Scenario: Deshacer
- **WHEN** tras empezar de nuevo el usuario deshace
- **THEN** vuelven todos los eventos y el marcador que había

#### Scenario: Sin eventos
- **WHEN** la cronología está vacía
- **THEN** el botón está desactivado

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

### Requirement: Botones con forma de botón en «Marcador»
«El vídeo no comienza con el principio del partido», «Modificar los puntos de partida» y «Restablecer» de «Atajos de teclado» MUST tener forma de botón visible (fondo de color suave, como los demás botones secundarios), para no confundirse con etiquetas.

#### Scenario: Antes del primer set
- **WHEN** se abre «Marcador» en un proyecto sin eventos
- **THEN** «El vídeo no comienza con el principio del partido» se ve como un botón, con fondo

#### Scenario: Atajos de teclado
- **WHEN** se despliega «Atajos de teclado»
- **THEN** «Restablecer» se ve como un botón, con fondo

### Requirement: Estado inicial sin separaciones de más
Al desplegar «El vídeo no comienza con el principio del partido», el estado inicial MUST NOT llevar líneas horizontales entre sus filas, salvo una entre «Equipo B» del marcador inicial y «Tiempos muertos ya pedidos», a la misma distancia de una y de otra.

#### Scenario: Desplegar
- **WHEN** se despliega el estado inicial
- **THEN** la única línea horizontal es la que separa el marcador inicial de «Tiempos muertos ya pedidos», centrada entre los dos
