# event-timeline Specification

## Purpose

Situar cada evento en el tiempo del vídeo y permitir revisar, corregir y validar toda la cronología.

## Requirements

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

### Requirement: Formatos de tiempo
El sistema MUST aceptar horas, minutos, segundos y milisegundos, y una forma rápida solo con cifras en la que las dos últimas son segundos, las dos anteriores minutos y el resto horas.

#### Scenario: Formato completo
- **WHEN** el usuario escribe `00:18.500`
- **THEN** se interpreta como 18 segundos y 500 milisegundos

#### Scenario: Formato con horas
- **WHEN** el usuario escribe `1:02:03.250`
- **THEN** se interpreta como 1 hora, 2 minutos, 3 segundos y 250 milisegundos

#### Scenario: Formato rápido
- **WHEN** el usuario escribe `18`, `1830` o `11830`
- **THEN** se interpreta como 18 s, 18 min 30 s o 1 h 18 min 30 s

#### Scenario: No válido
- **WHEN** el usuario escribe `12:75` o un valor negativo
- **THEN** se rechaza y se explica

### Requirement: Vista de cronología
El sistema MUST mostrar por cada evento su tiempo, tipo, equipo, marcador resultante y saque.

#### Scenario: Consultar
- **WHEN** el usuario abre la cronología
- **THEN** ve los eventos en orden con el marcador y saque tras cada uno

### Requirement: Editar eventos
El sistema MUST permitir editar tiempo y datos de un evento, insertar eventos en cualquier posición, eliminarlos y cambiar su orden.

#### Scenario: Insertar
- **WHEN** el usuario inserta un punto de B entre dos eventos
- **THEN** aparece en esa posición y se recalcula todo lo posterior

#### Scenario: Cambiar el tiempo
- **WHEN** el usuario modifica el tiempo de un evento
- **THEN** cambia el tiempo sin alterar el orden

### Requirement: Desplazar en bloque
El sistema MUST permitir sumar o restar un tiempo a los eventos seleccionados, a todos, o desde uno en adelante.

#### Scenario: Retrasar
- **WHEN** se desplazan +1,5 s todos los eventos desde uno dado
- **THEN** ese y los posteriores con tiempo se retrasan 1,5 s y los demás no cambian

#### Scenario: Resultado negativo
- **WHEN** el desplazamiento dejaría un tiempo negativo
- **THEN** no se aplica a ninguno y se explica

### Requirement: Ordenar cronológicamente
El sistema MUST ofrecer ordenar los eventos por tiempo, conservando el orden relativo de los simultáneos y dejando los que no tienen tiempo tras el evento al que siguen.

#### Scenario: Ordenar
- **WHEN** hay eventos fuera de orden y el usuario los ordena
- **THEN** quedan en orden de tiempo y se recalcula el marcador

### Requirement: Buscar eventos
El sistema MUST permitir localizar eventos por tipo, equipo, set, tiempo o marcador.

#### Scenario: Por marcador
- **WHEN** el usuario busca `18-20`
- **THEN** se muestran los eventos con ese marcador resultante

### Requirement: Inconsistencias
El sistema MUST señalar en el evento afectado los tiempos ausentes, negativos, fuera de orden o posteriores a la duración del vídeo si se indicó, y los eventos incoherentes con las reglas.

#### Scenario: Fuera de orden
- **WHEN** un evento tiene un tiempo anterior al que le precede
- **THEN** se señala y se ofrece ordenar

#### Scenario: Posterior al final
- **WHEN** la duración indicada es 1:30:00 y un evento está en 1:31:00
- **THEN** se señala

#### Scenario: Punto tras el final del set
- **WHEN** una edición deja puntos después de que el set esté ganado
- **THEN** se señalan y no alteran el marcador

#### Scenario: Final de set sin efecto
- **WHEN** una edición hace que un set con final registrado ya no esté ganado
- **THEN** se señala el final y no cuenta como set ganado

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
