# scoring-and-events Specification

## Purpose

Registrar con rapidez y sin riesgo lo que ocurre en el partido, con el historial de eventos como única fuente de verdad del marcador.

## Requirements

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

### Requirement: Registro rápido con teclado
El sistema MUST permitir registrar un punto y su tiempo sin ratón: tiempo en un único campo y una tecla por equipo, con el campo listo para el siguiente.

#### Scenario: Punto completo
- **WHEN** el usuario escribe `1830` y pulsa la tecla del equipo B
- **THEN** se registra un punto de B en 18:30.000 y el campo queda vacío y activo

#### Scenario: Tiempo no válido
- **WHEN** el tiempo escrito no es válido
- **THEN** no se registra el punto y se señala el error

#### Scenario: Campo vacío
- **WHEN** se suma un punto con el campo vacío y sin el cronómetro iniciado
- **THEN** el punto se registra sin tiempo y queda señalado como pendiente

### Requirement: Atajos configurables
El sistema MUST permitir cambiar los atajos de punto A, punto B, tiempo muerto A, tiempo muerto B, deshacer, rehacer, cambiar saque y cronómetro, y conservarlos en el equipo. Los de tiempo muerto son `Q` (A) y `W` (B) por defecto.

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
El panel MUST ofrecer empezar de nuevo la anotación: tras confirmar, indicando cuántos eventos se borran, MUST vaciar la cronología y poner el cronómetro a cero, y MUST conservar equipos, sets, diseños, presentación y vídeo elegido. Se MUST poder deshacer como cualquier otro cambio en los eventos; el cronómetro no se restaura.

#### Scenario: Empezar de nuevo
- **WHEN** con un set en juego, 5-3 y un tiempo muerto de A, el usuario pulsa «Empezar de nuevo» y confirma
- **THEN** la cronología queda vacía, no hay set en juego, se propone el set inicial y, al empezarlo, A tiene todos sus tiempos muertos

#### Scenario: Cancelar
- **WHEN** el usuario pulsa «Empezar de nuevo» y cancela
- **THEN** no cambia nada

#### Scenario: Deshacer
- **WHEN** tras empezar de nuevo el usuario deshace
- **THEN** vuelven todos los eventos y el marcador que había, y el cronómetro sigue a cero

#### Scenario: Sin eventos
- **WHEN** la cronología está vacía
- **THEN** el botón está desactivado
