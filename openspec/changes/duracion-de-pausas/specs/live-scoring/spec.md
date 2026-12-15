# Spec Delta

## MODIFIED Requirements

### Requirement: Cuentas atrás
El sistema MUST mostrar una cuenta atrás al registrar un tiempo muerto y otra, delante de la pantalla, al cerrar un set que no decide el partido, con las duraciones de los ajustes del partido: 30 segundos y 3 minutos por defecto. Son informativas: MUST NOT guardarse ni pasar al proyecto de escritorio.

#### Scenario: Tiempo muerto
- **WHEN** el local, llamado «Ibaiondo», pide un tiempo muerto
- **THEN** su botón dice «Tiempo muerto · Ibaiondo · 00:30» y cuenta hasta que llega a cero o se anota un punto

#### Scenario: Descanso entre sets
- **WHEN** se cierra el set 1
- **THEN** aparece una cuenta atrás desde 03:00, que se puede cerrar

#### Scenario: Recargar durante una cuenta atrás
- **WHEN** se recarga la página 10 segundos después de pedir un tiempo muerto
- **THEN** la cuenta sigue en 00:20

#### Scenario: Duraciones cambiadas
- **WHEN** en los ajustes el tiempo muerto dura 60 segundos y el descanso 5 minutos
- **THEN** la cuenta de un tiempo muerto empieza en 01:00 y la del descanso en 05:00

## ADDED Requirements

### Requirement: Duración de las pausas
Los ajustes del partido MUST incluir un apartado plegado «Pausas», cerrado al abrirlos, con la duración del tiempo muerto, en segundos de 10 a 300, y la del descanso entre sets, en minutos de 1 a 15. Por defecto MUST ser 30 segundos y 3 minutos. MUST guardarse con el partido, también en la nube, y MUST NOT cambiar el marcador, lo que se puede rehacer ni el vídeo del estudio.

#### Scenario: Sin tocar nada
- **WHEN** se abren los ajustes de un partido nuevo
- **THEN** «Pausas» está plegado y, al desplegarlo, el tiempo muerto dura 30 segundos y el descanso 3 minutos

#### Scenario: Cambiar durante una cuenta atrás
- **WHEN** 10 segundos después de pedir un tiempo muerto se pone a 60 segundos y se guarda
- **THEN** la cuenta sigue en 00:50

#### Scenario: Valor no válido
- **WHEN** se pone el tiempo muerto a 5 segundos o el descanso a 0 minutos y se guarda
- **THEN** se explica qué valor no es válido y no se guarda nada, y «Pausas» se abre si estaba cerrado

#### Scenario: Sets plegado
- **WHEN** se abren los ajustes de un partido
- **THEN** «Sets» también está plegado, para que «Pausas» no quede fuera de la vista, y se abre si tiene un valor no válido al guardar

#### Scenario: Tomar el control
- **WHEN** el partido tiene descansos de 5 minutos y otro dispositivo toma el control
- **THEN** en ese dispositivo el descanso también dura 5 minutos

#### Scenario: Partido guardado antes del cambio
- **WHEN** se abre un partido anotado con una versión anterior
- **THEN** sus pausas son de 30 segundos y 3 minutos
