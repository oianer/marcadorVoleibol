# Spec Delta

## Purpose

Ver en la propia web el vídeo del partido, para tomar de él los tiempos y comprobar el marcador antes de generar el resultado.

## ADDED Requirements

### Requirement: Abrir un vídeo del equipo
El sistema MUST permitir abrir un archivo de vídeo del dispositivo y reproducirlo en la página, desde el registro y desde la cronología, conservando el momento al cambiar de sección. MUST NOT subirlo, guardarlo con el proyecto ni incluirlo en el paquete.

#### Scenario: Cambiar de sección
- **WHEN** el vídeo está en 12:30 y el usuario pasa del registro a la cronología
- **THEN** sigue en 12:30

#### Scenario: Recargar la página
- **WHEN** el usuario recarga la página
- **THEN** el proyecto se conserva y se le ofrece elegir el vídeo otra vez

#### Scenario: Formato que el navegador no reproduce
- **WHEN** el navegador no puede reproducir el archivo
- **THEN** se explica y se puede seguir anotando escribiendo los tiempos

#### Scenario: Duración
- **WHEN** se abre un vídeo
- **THEN** la duración del vídeo del proyecto se rellena con la suya

### Requirement: Controlar la reproducción
El reproductor MUST permitir reproducir, pausar y moverse por el vídeo con sus controles y con el teclado: `Espacio` para reproducir o pausar y las flechas izquierda y derecha para retroceder o avanzar 5 segundos.

#### Scenario: Retroceder
- **WHEN** el vídeo está en 12:30 y se pulsa la flecha izquierda
- **THEN** pasa a 12:25

#### Scenario: Escribiendo
- **WHEN** el usuario escribe en un campo distinto del tiempo rápido
- **THEN** esas teclas no actúan sobre el vídeo

### Requirement: Marcador sobre el vídeo
El reproductor MUST mostrar sobre el vídeo el marcador que se verá en el resultado en ese instante, con su diseño, posición y periodo de visibilidad, y permitir ocultarlo.

#### Scenario: Comprobar un punto
- **WHEN** hay un punto en 12:30 y el vídeo pasa por ese momento
- **THEN** el marcador cambia en 12:30

#### Scenario: Retroceder
- **WHEN** el usuario retrocede a antes de ese punto
- **THEN** el marcador vuelve a mostrar el anterior

#### Scenario: Eventos sin tiempo
- **WHEN** quedan eventos sin tiempo
- **THEN** se avisa de que el marcador mostrado puede no ser el definitivo

### Requirement: Completar tiempos pendientes
Con un vídeo abierto, el sistema MUST permitir poner tiempo a los eventos que no lo tienen: indica cuál toca, en el orden de la cronología, y con una sola acción le asigna el momento actual del vídeo y pasa al siguiente.

#### Scenario: Siguiente
- **WHEN** hay tres eventos sin tiempo y se asigna el primero en 03:10
- **THEN** queda en 03:10 y se indica el segundo

#### Scenario: Punto que cierra el set
- **WHEN** se asigna tiempo al punto que cierra un set
- **THEN** el final de ese set recibe el mismo tiempo

#### Scenario: Equivocación
- **WHEN** el usuario deshace
- **THEN** el último evento asignado vuelve a quedar sin tiempo

### Requirement: Ir al momento de un evento
Con un vídeo abierto, la cronología MUST permitir ir al momento de cualquier evento que tenga tiempo.

#### Scenario: Revisar
- **WHEN** el usuario pide ver un punto registrado en 12:30
- **THEN** el vídeo se sitúa en 12:25, para ver la jugada
