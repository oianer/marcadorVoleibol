# Spec Delta

## ADDED Requirements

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
