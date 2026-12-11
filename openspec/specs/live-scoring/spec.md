# live-scoring Specification

## Purpose

Anotar un partido desde el móvil mientras se juega, con una pantalla sencilla que funciona sin cobertura y registra la hora real de cada evento para ajustarlo después al vídeo.

## Requirements

### Requirement: Datos para empezar
El sistema MUST permitir crear un partido para anotar con solo el nombre (opcional) y el color de cada equipo, si se juega al mejor de 3 o de 5 sets y qué equipo saca primero, y MUST aplicar el resto de reglas por defecto.

#### Scenario: Crear con lo mínimo
- **WHEN** se escriben los dos nombres, se eligen los colores, al mejor de 5 y saca el local
- **THEN** empieza el set 1 con 0-0 y saque del local, a 25 puntos con 2 de diferencia y el quinto a 15

#### Scenario: Sin nombres
- **WHEN** se empieza sin escribir el nombre de un equipo
- **THEN** el partido se crea y ese equipo se llama «Local» o «Visitante», según el caso

### Requirement: Pantalla de anotar
El sistema MUST mostrar, en un móvil en horizontal, una zona grande por equipo con su nombre, color y puntos, y además los sets ganados, los tiempos muertos pedidos en el set y qué equipo saca.

#### Scenario: Consultar
- **WHEN** el set 2 va 14-12, los sets 1-0, el local ha pedido un tiempo muerto y saca el local
- **THEN** la pantalla muestra todo ello sin desplazarse

#### Scenario: Móvil en vertical
- **WHEN** el móvil está en vertical
- **THEN** se sigue pudiendo anotar, con las zonas una encima de otra

#### Scenario: Cabecera
- **WHEN** se está anotando el set 2 con los sets 1-0
- **THEN** arriba están «Volver», en el centro el resultado del partido en sets, destacado, y «Compartir» con su icono; debajo, centrado, «En curso: Set 2»

#### Scenario: Marcas del equipo
- **WHEN** un equipo tiene el saque y ha pedido un tiempo muerto de dos
- **THEN** su zona muestra «Saque» con una pelota de voleibol y dos marcas, una de ellas rellena

#### Scenario: Pantalla de ordenador
- **WHEN** se anota en una ventana ancha y alta
- **THEN** la pantalla queda centrada, con zonas de tamaño contenido en lugar de llenar la ventana

#### Scenario: Botones de acción
- **WHEN** se está anotando
- **THEN** «Deshacer», en rojo y con su icono, y los botones del saque comparten fila y tamaño

### Requirement: Sumar un punto
Tocar la zona de un equipo MUST sumarle un punto y registrar la hora real del toque.

#### Scenario: Punto
- **WHEN** a las 18:32:05,120 se toca la zona del visitante con 14-12
- **THEN** el marcador pasa a 14-13 y el punto queda registrado a las 18:32:05,120

### Requirement: Saque
El sistema MUST deducir el saque según las reglas, permitir elegir quién saca al empezar cada set y permitir corregirlo en cualquier momento.

#### Scenario: Gana el que recibe
- **WHEN** saca el local y el punto es del visitante
- **THEN** pasa a sacar el visitante

#### Scenario: Corregir
- **WHEN** se indica que saca el otro equipo
- **THEN** se registra el cambio de saque y los siguientes puntos parten de él

### Requirement: Tiempos muertos
El sistema MUST permitir registrar un tiempo muerto de un equipo y avisar si supera los permitidos en el set.

#### Scenario: Tercer tiempo muerto
- **WHEN** un equipo con 2 tiempos muertos pedidos en el set pide otro
- **THEN** se avisa y solo se registra si se confirma

### Requirement: Cuentas atrás
El sistema MUST mostrar una cuenta atrás de 30 segundos al registrar un tiempo muerto y otra de 3 minutos, delante de la pantalla, al cerrar un set que no decide el partido. Son informativas: MUST NOT guardarse ni pasar al proyecto de escritorio.

#### Scenario: Tiempo muerto
- **WHEN** un equipo pide un tiempo muerto
- **THEN** su botón cuenta desde 00:30 hasta que llega a cero o se anota un punto

#### Scenario: Descanso entre sets
- **WHEN** se cierra el set 1
- **THEN** aparece una cuenta atrás desde 03:00, que se puede cerrar

#### Scenario: Recargar durante una cuenta atrás
- **WHEN** se recarga la página 10 segundos después de pedir un tiempo muerto
- **THEN** la cuenta sigue en 00:20

### Requirement: Deshacer
El sistema MUST permitir deshacer el último evento registrado, repetidamente.

#### Scenario: Toque equivocado
- **WHEN** se suma por error un punto al local y se deshace
- **THEN** el marcador y el saque vuelven a como estaban

### Requirement: Final de set
Cuando un equipo gana el set según las reglas, el sistema MUST ofrecer cerrarlo, MUST NOT cerrarlo sin confirmación y, al confirmarlo, MUST mostrar el siguiente a 0-0, que empieza al elegir quién saca o al anotar su primer punto.

#### Scenario: Set ganado
- **WHEN** el local llega a 25-23
- **THEN** se ofrece cerrar el set; si se confirma, se suma a sus sets y se muestra el siguiente

#### Scenario: Primer punto sin elegir saque
- **WHEN** tras cerrar el set 1 se toca la zona de un equipo
- **THEN** empieza el set 2 con ese punto, y deshacerlo una vez vuelve al descanso

#### Scenario: No confirmar
- **WHEN** se rechaza cerrar el set
- **THEN** se puede deshacer el punto o seguir anotando

#### Scenario: Fin del partido
- **WHEN** se cierra el set que decide el partido
- **THEN** el partido queda terminado y no se ofrecen más sets

### Requirement: Anotar sin conexión
El sistema MUST registrar cada evento al instante en el propio móvil, sin esperar a la red, y conservarlo aunque se cierre o se recargue la página.

#### Scenario: Sin cobertura
- **WHEN** no hay conexión y se suman tres puntos
- **THEN** el marcador avanza al instante y se indica que hay 3 cambios guardados que se enviarán solos

#### Scenario: Recargar
- **WHEN** se recarga la página con eventos sin enviar
- **THEN** el partido sigue igual y los eventos siguen pendientes de enviar

### Requirement: Envío automático
El sistema MUST enviar a la nube los eventos pendientes cuando haya conexión, sin intervención, sin duplicarlos ni cambiar su hora real. Mientras el envío funcione, MUST NOT mostrar ningún aviso sobre él.

#### Scenario: Vuelve la cobertura
- **WHEN** vuelve la conexión con 3 eventos pendientes
- **THEN** se envían, el indicador desaparece y en la nube constan una sola vez con la hora del toque

### Requirement: Tomar el control
Abrir el enlace de edición en otro dispositivo MUST permitir que ese dispositivo pase a anotar desde el estado de la nube; el dispositivo anterior MUST pasar a solo lectura y avisar.

#### Scenario: Relevo
- **WHEN** otra persona abre el enlace de edición y confirma que toma el control
- **THEN** anota desde el marcador de la nube y el móvil anterior muestra que ya no anota

#### Scenario: Eventos sin enviar al perder el control
- **WHEN** un móvil pierde el control con 2 eventos sin enviar
- **THEN** no se envían y se le indica que se han descartado
