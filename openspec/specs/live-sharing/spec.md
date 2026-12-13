# live-sharing Specification

## Purpose

Guardar en la nube, sin cuentas, los partidos anotados en directo para que las familias los sigan mientras se juegan y para llevarlos después a la aplicación de escritorio.

## Requirements

### Requirement: Partido sin cuentas
Al crear un partido para anotar, el sistema MUST darle un enlace de edición secreto y un código de lectura corto, sin pedir registro ni datos personales.

#### Scenario: Crear
- **WHEN** se crea un partido con conexión
- **THEN** se obtienen un enlace de edición y un código de lectura que se pueden copiar o compartir

#### Scenario: Crear sin conexión
- **WHEN** se crea un partido sin conexión
- **THEN** se puede anotar igualmente, y enlace y código se obtienen en cuanto hay red

### Requirement: Permisos
Solo el dispositivo que tiene el control mediante el enlace de edición MUST poder modificar un partido; el código de lectura MUST NOT permitir modificarlo ni obtener el enlace de edición.

#### Scenario: Con el código
- **WHEN** alguien abre el partido con el código de lectura
- **THEN** puede verlo, pero no anotar

#### Scenario: Enlace falso
- **WHEN** se intenta modificar un partido con un enlace de edición incorrecto
- **THEN** se rechaza sin revelar si el partido existe

### Requirement: Seguir en directo
Con el código de lectura, el sistema MUST mostrar los nombres y colores de los equipos, el marcador del set, los sets ganados, los tiempos muertos pedidos en el set y el saque, y actualizarlos solos en pocos segundos.

#### Scenario: Punto anotado
- **WHEN** quien anota suma un punto con conexión
- **THEN** quien sigue el partido lo ve en menos de 10 segundos sin recargar

#### Scenario: Partido terminado
- **WHEN** el partido ha terminado
- **THEN** se muestra el resultado final y los resultados de cada set

### Requirement: Antigüedad de los datos
La página de seguimiento MUST indicar cuánto hace que se actualizaron los datos y MUST distinguir si es por falta de conexión de quien la mira.

#### Scenario: Quien anota sin cobertura
- **WHEN** hace 40 segundos que no llegan datos nuevos
- **THEN** se indica «actualizado hace 40 s»

#### Scenario: Quien mira sin cobertura
- **WHEN** quien sigue el partido pierde la conexión
- **THEN** se le indica que no tiene conexión y se reintenta al volver

### Requirement: Datos publicados
La nube MUST guardar solo los nombres y colores de los equipos, las reglas y la cronología con la hora real de cada evento, y MUST NOT guardar jugadoras, escudos ni datos de quien anota.

#### Scenario: Revisar lo guardado
- **WHEN** se consulta un partido en la nube
- **THEN** no contiene nombres de jugadoras, imágenes ni datos de las personas que lo han anotado o visto

### Requirement: Borrado automático
El sistema MUST borrar cada partido de la nube 30 días después de su última modificación.

#### Scenario: Caducado
- **WHEN** se usa el código de un partido modificado por última vez hace 31 días
- **THEN** se indica que el partido ya no está disponible

### Requirement: Abuso
El sistema MUST limitar cuántos partidos se pueden crear y cuántas consultas se pueden hacer desde un mismo origen en poco tiempo, sin afectar al uso normal de un partido.

#### Scenario: Probar códigos
- **WHEN** desde un mismo origen se prueban cientos de códigos en un minuto
- **THEN** se rechazan las consultas siguientes durante un tiempo

#### Scenario: Seguimiento normal
- **WHEN** cincuenta familias siguen el mismo partido durante dos horas
- **THEN** todas lo ven actualizado

### Requirement: Historial del partido
Con el partido terminado, el enlace para seguirlo MUST abrir la ventana de fin de partido, con «Estadísticas» y «Compartir» como al anotar, mientras el partido siga en la nube. Las estadísticas MUST obtenerse del registro que ya se publica con el código de lectura, sin publicar datos nuevos.

#### Scenario: Enlace pasado durante el partido
- **WHEN** una familia abre al día siguiente el enlace que recibió para seguir el partido
- **THEN** ve la ventana de fin de partido y puede abrir «Estadísticas»

#### Scenario: Partido en juego
- **WHEN** se abre el enlace con el partido aún en juego
- **THEN** se sigue el partido como hasta ahora, y al terminar aparece la ventana de fin de partido

#### Scenario: Partido eliminado o caducado
- **WHEN** se abre el enlace de un partido que ya no está en la nube
- **THEN** se indica que el partido ya no está disponible

### Requirement: Eliminar de la nube
El dispositivo que tiene el control de un partido MUST poder borrarlo de la nube; un enlace de edición incorrecto MUST rechazarse sin revelar si el partido existe.

#### Scenario: Eliminar
- **WHEN** quien anota elimina un partido con conexión
- **THEN** su código y su enlace dejan de dar acceso al partido

#### Scenario: Sin el control
- **WHEN** un dispositivo que ha perdido el control intenta borrarlo de la nube
- **THEN** se rechaza y el partido sigue en la nube
