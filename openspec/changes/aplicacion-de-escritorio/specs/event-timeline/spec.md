# Spec Delta

## MODIFIED Requirements

### Requirement: Tiempo manual
El sistema MUST obtener los tiempos solo de lo que escribe el usuario, del vídeo abierto en la aplicación o del cronómetro que maneja, en ese orden de preferencia, y MUST NOT aparentar sincronización con un reproductor externo.

#### Scenario: Registrar
- **WHEN** el usuario va a registrar un punto sin vídeo abierto
- **THEN** puede escribir el tiempo que ve en el reproductor o usar el cronómetro manual

#### Scenario: Vídeo abierto
- **WHEN** el vídeo está en 18:30.200, el campo de tiempo está vacío y se suma un punto
- **THEN** el punto se registra en 18:30.200, esté reproduciéndose o en pausa

#### Scenario: Tiempo escrito con vídeo abierto
- **WHEN** hay un vídeo abierto y el usuario ha escrito un tiempo
- **THEN** prevalece el escrito

### Requirement: Registrar con el cronómetro
Sin vídeo abierto y con el cronómetro iniciado o en pausa, el sistema MUST asignar su tiempo, con milisegundos, a todo evento que se registre desde el panel sin tiempo escrito.

#### Scenario: Punto
- **WHEN** el cronómetro marca 18:30.200, el campo de tiempo está vacío y se suma un punto
- **THEN** el punto se registra en 18:30.200

#### Scenario: Tiempo escrito
- **WHEN** el cronómetro está en marcha y el usuario ha escrito un tiempo
- **THEN** prevalece el escrito y el cronómetro no cambia

#### Scenario: Con vídeo abierto
- **WHEN** hay un vídeo abierto y el cronómetro está en marcha
- **THEN** se usa el momento del vídeo
