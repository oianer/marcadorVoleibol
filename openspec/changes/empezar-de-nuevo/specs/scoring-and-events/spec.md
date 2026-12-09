# Spec Delta

## ADDED Requirements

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
