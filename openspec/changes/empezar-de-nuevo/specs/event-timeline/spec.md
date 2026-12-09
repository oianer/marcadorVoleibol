# Spec Delta

## MODIFIED Requirements

### Requirement: Cronómetro manual
El sistema MUST ofrecer un cronómetro que el usuario inicia, pausa, pone a cero y ajusta a un tiempo concreto, también con atajo para iniciar y pausar, y MUST indicar que no está conectado al reproductor. Al ponerlo a cero con eventos anotados, MUST preguntar si se pone a cero solo el cronómetro o se empieza de nuevo la anotación.

#### Scenario: Ajustar
- **WHEN** el usuario ajusta el cronómetro a `12:30` y lo inicia
- **THEN** avanza desde 12:30

#### Scenario: Pausar
- **WHEN** el usuario pausa el cronómetro y lo reanuda un minuto después
- **THEN** continúa desde el tiempo en que se pausó

#### Scenario: Pestaña en segundo plano
- **WHEN** la pestaña pasa diez minutos en segundo plano con el cronómetro en marcha
- **THEN** al volver ha avanzado diez minutos, sin retraso acumulado

#### Scenario: Poner a cero con eventos
- **WHEN** hay eventos anotados y el usuario pulsa «Poner a cero»
- **THEN** elige entre «Solo el cronómetro», que conserva los eventos, y «Empezar de nuevo», que también los borra

#### Scenario: Poner a cero sin eventos
- **WHEN** la cronología está vacía y el usuario pulsa «Poner a cero»
- **THEN** el cronómetro se pone a cero sin preguntar
