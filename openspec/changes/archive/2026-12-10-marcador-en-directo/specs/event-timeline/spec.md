# Spec Delta

## MODIFIED Requirements

### Requirement: Tiempo manual
El sistema MUST obtener los tiempos solo de lo que escribe el usuario, del vídeo abierto en la aplicación, del cronómetro que maneja o de sincronizar la hora real de los eventos a partir de uno que el usuario sitúa, en ese orden de preferencia, y MUST NOT aparentar sincronización con un reproductor externo.

#### Scenario: Registrar
- **WHEN** el usuario va a registrar un punto sin vídeo abierto
- **THEN** puede escribir el tiempo que ve en el reproductor o usar el cronómetro manual

#### Scenario: Vídeo abierto
- **WHEN** el vídeo está en 18:30.200, el campo de tiempo está vacío y se suma un punto
- **THEN** el punto se registra en 18:30.200, esté reproduciéndose o en pausa

#### Scenario: Tiempo escrito con vídeo abierto
- **WHEN** hay un vídeo abierto y el usuario ha escrito un tiempo
- **THEN** prevalece el escrito

## ADDED Requirements

### Requirement: Sincronizar con la hora real
En un proyecto cuyos eventos tienen hora real, el sistema MUST permitir indicar qué momento del vídeo corresponde a un evento y dar a los demás eventos el tiempo de vídeo que resulta de su diferencia de hora real con él.

#### Scenario: Primer punto
- **WHEN** el primer punto se registró a las 18:32:05,120, el segundo a las 18:32:41,000 y se indica que el primero está en el 01:10.000 del vídeo
- **THEN** el primero queda en 01:10.000 y el segundo en 01:45.880

#### Scenario: Tiempos ya puestos
- **WHEN** se sincroniza un proyecto con eventos que ya tenían tiempo de vídeo
- **THEN** se avisa de cuántos cambiarán y solo se aplica si se confirma

#### Scenario: Antes del inicio del vídeo
- **WHEN** la sincronización dejaría eventos con tiempo negativo
- **THEN** se aplica y esos eventos se señalan como inconsistentes

### Requirement: Volver a sincronizar desde un evento
El sistema MUST permitir sincronizar solo un evento y los posteriores, para cuando la grabación se interrumpió y se reanudó dentro del mismo vídeo.

#### Scenario: Corte de grabación
- **WHEN** se sincroniza desde el punto 10-8 situándolo en el 12:00.000
- **THEN** ese punto y los posteriores se recalculan desde él, y los anteriores no cambian
