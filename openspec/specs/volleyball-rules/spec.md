# volleyball-rules Specification

## Purpose

Definir cómo se gana un set y un partido, desde qué estado puede empezar un proyecto y qué equipo tiene el saque en cada momento.

## Requirements

### Requirement: Formato de partido
El sistema MUST admitir partidos al mejor de 3 y al mejor de 5 sets, en los que gana quien alcanza 2 o 3 sets respectivamente, y partidos amistosos, sin número de sets fijo, que terminan cuando la persona lo indica.

#### Scenario: Mejor de 3
- **WHEN** un equipo gana su segundo set al mejor de 3
- **THEN** el partido figura como terminado y no se ofrece otro set

#### Scenario: Mejor de 5
- **WHEN** un equipo gana su segundo set al mejor de 5
- **THEN** el partido continúa

#### Scenario: Amistoso
- **WHEN** un equipo gana su tercer set en un amistoso
- **THEN** el partido continúa hasta que se indique que ha terminado

### Requirement: Reglas de cada set
El sistema MUST permitir configurar en cada set el objetivo de puntos y la diferencia mínima, con 25 y 2 por defecto, y objetivo 15 en el decisivo (tercero al mejor de 3, quinto al mejor de 5). En un amistoso no hay set decisivo: MUST aplicarse a todos los sets una misma regla, 25 y 2 por defecto.

#### Scenario: Set decisivo
- **WHEN** se inicia el quinto set al mejor de 5
- **THEN** se proponen objetivo 15 y diferencia 2, modificables en los sets del proyecto

#### Scenario: Quinto set de un amistoso
- **WHEN** se inicia el quinto set de un amistoso sin otras reglas
- **THEN** se propone objetivo 25 y diferencia 2

#### Scenario: Reglas personalizadas
- **WHEN** un set tiene objetivo 21 y diferencia 1 y el marcador llega a 21-20
- **THEN** el set está ganado

#### Scenario: Valores no válidos
- **WHEN** se indica un objetivo o una diferencia menor que 1
- **THEN** se rechaza y se explica

### Requirement: Opciones plegadas de los sets
La pantalla de sets MUST mostrar las reglas oficiales como texto y, debajo, dos opciones: otras reglas, que despliega las de cada set, y un vídeo que no empieza al principio del partido, que despliega el estado inicial. Al desmarcarlas MUST volver, respectivamente, a las reglas oficiales y al set 1 con 0-0 y sin tiempos muertos pedidos. MUST verse una al lado de otra, y una bajo otra en una ventana estrecha.

#### Scenario: Reglas oficiales
- **WHEN** se abren los sets de un proyecto nuevo
- **THEN** se leen las reglas oficiales y no hay casillas de reglas ni de estado inicial a la vista

### Requirement: Final de set
Un set MUST considerarse ganado solo si un equipo alcanza el objetivo con la diferencia mínima.

#### Scenario: Marcadores con objetivo 25 y diferencia 2
- **WHEN** el marcador es 25-23, 26-24 o 31-29
- **THEN** el set está ganado

#### Scenario: Sin diferencia suficiente
- **WHEN** el marcador es 25-24 o 30-29
- **THEN** el set continúa

### Requirement: Comportamiento al terminar un set
Al ganarse un set, el sistema MUST mostrar el resultado, actualizar los sets ganados y no sumar más puntos en ese set. El siguiente MUST empezar solo cuando el usuario sume su primer punto o lo confirme.

#### Scenario: Set ganado
- **WHEN** se registra el punto que cierra el set
- **THEN** se muestra el resultado, aumenta el contador del ganador y se ofrece comenzar el siguiente

#### Scenario: Nuevo set
- **WHEN** el usuario confirma un nuevo set
- **THEN** puede indicar saque, marcador inicial y tiempos muertos ya pedidos antes de empezar

### Requirement: Estado inicial libre
El sistema MUST permitir empezar en cualquier set y marcador, indicando formato, número de set, sets ganados, puntuación, saque, objetivo y diferencia.

#### Scenario: Inicio en 24-24
- **WHEN** un set empieza 24-24 y el equipo A suma dos puntos seguidos
- **THEN** el set termina 26-24

#### Scenario: Inicio 12-15
- **WHEN** un set empieza 12-15 y anota el equipo A
- **THEN** el marcador es 13-15

#### Scenario: Marcador inicial ya ganador
- **WHEN** se indica un inicio de 25-20 con objetivo 25
- **THEN** se rechaza porque el set ya estaría terminado

#### Scenario: Sets imposibles
- **WHEN** los sets ganados no son compatibles con el número de set o el formato
- **THEN** se rechaza y se explica

### Requirement: Sets anteriores y sets aislados
El sistema MUST permitir anotar el resultado de sets anteriores sin registrar sus puntos, y crear un proyecto de un solo set sin configurar los anteriores.

#### Scenario: Sets anteriores
- **WHEN** se anotan 25-20 y 22-25 como sets anteriores
- **THEN** el proyecto empieza en el tercer set con un set por equipo

#### Scenario: Set aislado
- **WHEN** se crea un proyecto solo para el tercer set con sets 1-1
- **THEN** se puede empezar sin indicar los resultados anteriores

### Requirement: Saque
El sistema MUST asignar el saque al equipo que anota y permitir cambiarlo manualmente.

#### Scenario: Anota quien saca
- **WHEN** anota el equipo que saca
- **THEN** conserva el saque

#### Scenario: Anota el receptor
- **WHEN** anota el equipo receptor
- **THEN** pasa a sacar

#### Scenario: Cambio manual
- **WHEN** el usuario cambia el saque manualmente
- **THEN** cambia el equipo que saca, el marcador no varía y el cambio figura en la cronología

### Requirement: Máximo de tiempos muertos
El sistema MUST permitir configurar en cada set el máximo de tiempos muertos que puede pedir cada equipo, de 0 a 5, con 2 por defecto.

#### Scenario: Por defecto
- **WHEN** se crea un proyecto
- **THEN** todos sus sets proponen 2 tiempos muertos por equipo

#### Scenario: Cambiar un set
- **WHEN** el usuario indica 1 como máximo del tercer set
- **THEN** en ese set cada equipo puede pedir uno y los demás sets no cambian

#### Scenario: Valor no válido
- **WHEN** se indica un número negativo, mayor que 5 o con decimales
- **THEN** se rechaza y se explica

### Requirement: Pedir un tiempo muerto
Un tiempo muerto MUST contar solo con un set en juego y mientras el equipo no haya alcanzado el máximo de ese set. No altera el marcador, el saque ni los sets, y cada set empieza sin ninguno pedido.

#### Scenario: Máximo alcanzado
- **WHEN** un equipo ha pedido los 2 de un set y se registra otro
- **THEN** no cuenta y se indica que no le quedan

#### Scenario: Set nuevo
- **WHEN** empieza el set siguiente
- **THEN** ambos equipos vuelven a tener todos disponibles

#### Scenario: Corrección de marcador
- **WHEN** se corrige el marcador después de un tiempo muerto
- **THEN** el tiempo muerto sigue contando

### Requirement: Tiempos muertos ya pedidos al empezar
El sistema MUST permitir indicar, para un proyecto o un set que empieza ya en juego, cuántos tiempos muertos ha pedido cada equipo, con 0 por defecto.

#### Scenario: Vídeo que empieza a mitad de set
- **WHEN** el estado inicial indica que el equipo A ya ha pedido uno de 2
- **THEN** en el primer set solo puede pedir otro

#### Scenario: Más que el máximo
- **WHEN** se indican más tiempos pedidos que el máximo del set
- **THEN** se rechaza y se explica

### Requirement: Cerrar un set de un amistoso en cualquier momento
En un amistoso, el sistema MUST permitir cerrar el set en juego con cualquier marcador en el que se haya anotado al menos un punto, aunque nadie haya llegado al objetivo, por ejemplo porque se acaba el tiempo. Lo gana el equipo que va por delante; si está empatado, el set MUST cerrarse en empate, sin sumar a ningún equipo, y MUST contar como set jugado para numerar el siguiente. En los partidos al mejor de 3 o de 5 MUST seguir haciendo falta ganar el set.

#### Scenario: Set cortado
- **WHEN** en un amistoso se cierra el set con 18-15
- **THEN** el set lo gana el local, con 18-15, y suma un set

#### Scenario: Set empatado
- **WHEN** en un amistoso, en el set 2, se cierra el set con 20-20
- **THEN** el set queda 20-20 sin ganador, ningún equipo suma un set y el siguiente es el set 3

#### Scenario: Sin puntos
- **WHEN** en un amistoso el set va 0-0
- **THEN** no se puede cerrar

#### Scenario: Partido oficial
- **WHEN** al mejor de 5 el set va 18-15
- **THEN** no se puede cerrar

### Requirement: Fin de un amistoso
Un amistoso MUST terminar solo cuando la persona lo indica, entre dos sets. Tras indicarlo MUST NOT poder sumarse puntos ni empezar sets. Gana el partido quien tenga más sets ganados; con los mismos, también si todos los sets acabaron empatados, MUST terminar en empate. Deshacer el fin MUST volver al descanso entre sets.

#### Scenario: Gana el local
- **WHEN** se indica el fin de un amistoso con 3-1 en sets
- **THEN** el partido está terminado y lo gana el local

#### Scenario: Empate
- **WHEN** se indica el fin de un amistoso con 2-2 en sets
- **THEN** el partido está terminado, en empate

#### Scenario: Con un set en juego
- **WHEN** hay un set en juego
- **THEN** no se puede indicar el fin del partido hasta cerrarlo

#### Scenario: Deshacer el fin
- **WHEN** se deshace el fin de un amistoso
- **THEN** se vuelve al descanso y se puede empezar otro set
