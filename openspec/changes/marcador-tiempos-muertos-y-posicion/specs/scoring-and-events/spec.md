# Spec Delta

## MODIFIED Requirements

### Requirement: Panel de control
El panel MUST mostrar marcador, sets ganados, saque y los tiempos muertos que le quedan a cada equipo, y ofrecer botones grandes para sumar un punto a cada equipo, además de pedir un tiempo muerto de cada uno, cambiar el saque, corregir el marcador, deshacer y rehacer.

#### Scenario: Sumar punto
- **WHEN** el usuario pulsa el botón del equipo A con un set en juego
- **THEN** se añade un punto de A con el tiempo indicado y se actualizan marcador y saque

#### Scenario: Sin set en juego
- **WHEN** no hay ningún set en juego
- **THEN** no se pueden sumar puntos ni pedir tiempos muertos y se indica cómo continuar

#### Scenario: Pedir un tiempo muerto
- **WHEN** el usuario pulsa el tiempo muerto del equipo B con un set en juego
- **THEN** se registra con el tiempo indicado y a B le queda uno menos

#### Scenario: Sin tiempos disponibles
- **WHEN** un equipo no tiene tiempos muertos disponibles
- **THEN** su botón está desactivado

### Requirement: Atajos configurables
El sistema MUST permitir cambiar los atajos de punto A, punto B, tiempo muerto A, tiempo muerto B, deshacer, rehacer, cambiar saque y cronómetro, y conservarlos en el navegador. Los de tiempo muerto son `Q` (A) y `W` (B) por defecto.

#### Scenario: Conflicto
- **WHEN** se asigna a una acción una tecla ya usada por otra o necesaria para escribir tiempos
- **THEN** se rechaza y se indica el conflicto

#### Scenario: Escribir en otro campo
- **WHEN** el usuario escribe en un campo distinto del tiempo rápido
- **THEN** los atajos no modifican el marcador

#### Scenario: Atajos personalizados anteriores
- **WHEN** el usuario tenía atajos guardados, uno de ellos en `Q`, antes de existir los tiempos muertos
- **THEN** conserva los suyos y el tiempo muerto de A queda sin tecla hasta que le asigne una

### Requirement: Eventos registrados
El sistema MUST registrar inicio de set, punto, tiempo muerto, cambio manual de saque, corrección y final de set, cada uno con identificador único, tipo, equipo si procede, tiempo de vídeo, fecha de registro y los datos para reconstruir el estado. Los tiempos muertos MUST poder editarse, insertarse, buscarse y eliminarse como los demás.

#### Scenario: Partido registrado
- **WHEN** se juega un set con un tiempo muerto, un cambio manual de saque y una corrección
- **THEN** la cronología contiene todos esos eventos, incluidos inicio y final

#### Scenario: Insertar uno de más
- **WHEN** en la cronología se inserta un tercer tiempo muerto de un equipo con máximo 2
- **THEN** se señala el que sobra según el orden de la lista y no cuenta
