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

### Requirement: Ventana de fin de partido
Cuando el partido termina, la pantalla de anotar MUST mostrar en lugar de las zonas de los equipos una ventana con el nombre de cada equipo en un recuadro de su color y sus sets ganados en grande, el ganador primero, y en la línea siguiente los parciales de cada set en ese mismo orden, separados por « / ». Debajo de la ventana MUST haber un botón «Estadísticas» y otro «Compartir», cada uno con su icono.

#### Scenario: Partido terminado
- **WHEN** el local gana 3-1 con sets 25-20, 23-25, 25-18 y 25-21
- **THEN** se ve el recuadro del local con «3» y el del visitante con «1», cada uno de su color, y debajo «25-20 / 23-25 / 25-18 / 25-21»

#### Scenario: Gana el visitante
- **WHEN** el visitante gana 3-0
- **THEN** su recuadro va primero y los parciales se escriben con sus puntos primero

#### Scenario: Deshacer el último punto
- **WHEN** con la ventana a la vista se pulsa «Deshacer»
- **THEN** la ventana desaparece y vuelven las zonas de los equipos

### Requirement: Título y cabecera al terminar
Con el partido terminado, la ventana de fin de partido MUST llevar encima el título «Partido terminado» y la cabecera MUST NOT mostrar el recuadro con el resultado en sets. Mientras se juega, el recuadro MUST verse.

#### Scenario: Cabecera al terminar
- **WHEN** se cierra el último set del partido
- **THEN** «Partido terminado» aparece sobre la ventana y el recuadro de la cabecera desaparece

#### Scenario: Cabecera al deshacer
- **WHEN** con la ventana a la vista se pulsa «Deshacer»
- **THEN** el recuadro de la cabecera vuelve a verse

### Requirement: Estadísticas del partido
«Estadísticas» MUST abrir una pantalla con «Volver» arriba a la izquierda y compartir arriba a la derecha; la fecha, la hora de inicio y la duración total del partido; el resultado en los colores de cada equipo; y, por cada set, su duración, el tanteo final de cada equipo y su cronología. MUST NOT mostrar más datos.

#### Scenario: Duraciones
- **WHEN** el primer punto del set 1 se anotó a las 11:01:20 y el set se cerró a las 11:26:46
- **THEN** el set 1 dura 25:26 y la cabecera muestra la fecha, «11:01» y la duración total

#### Scenario: Volver
- **WHEN** se pulsa «Volver» en «Estadísticas»
- **THEN** se vuelve a la ventana de fin de partido

### Requirement: Cronología de un set
La cronología de un set MUST tener dos filas, una por equipo. Cada punto MUST aparecer como el tanteo de quien lo gana, en su fila y en un recuadro de su color, en el orden en que se jugaron. Cada tiempo muerto MUST aparecer como un reloj en la fila del equipo que lo pidió, entre los dos puntos en que se pidió.

#### Scenario: Cronología de un set
- **WHEN** en el set 1 el local gana los 5 primeros puntos y el visitante los 4 siguientes
- **THEN** la fila del local empieza con 1, 2, 3, 4 y 5, y la del visitante, vacía en esas columnas, sigue con 1, 2, 3 y 4

#### Scenario: Tiempo muerto
- **WHEN** el visitante pide un tiempo muerto con 14-11 en el set 1
- **THEN** en la fila del visitante hay un reloj entre el punto que llevó al 14-11 y el siguiente

### Requirement: Set deslizante
Cuando la cronología de un set no quepa en la pantalla, MUST poder desplazarse en horizontal con el dedo dejando a la vista los tanteos finales del set, y MUST comportarse igual con el móvil en horizontal y en vertical.

#### Scenario: Ver el final de un set
- **WHEN** en un móvil en horizontal se desliza hacia la izquierda la cronología del set 1
- **THEN** aparecen los últimos puntos del set y los recuadros con el tanteo final siguen a la vista

#### Scenario: Móvil en vertical
- **WHEN** se mira «Estadísticas» con el móvil en vertical
- **THEN** caben menos puntos, y cada set se desliza igual que en horizontal

### Requirement: Compartir el resultado
«Compartir», en la ventana de fin de partido y en «Estadísticas», MUST ofrecer «Compartir imagen» con icono de cámara, «Compartir PDF» y «Compartir historial». La imagen y el PDF MUST generarse en el dispositivo solo al pedirlos, MUST llevar al pie el símbolo de Rotamos y «Marcador · Rotamos» y MUST NOT enviarse a ningún servidor. «Compartir historial» MUST compartir el enlace del partido, que abre su ventana de fin de partido.

#### Scenario: Imagen
- **WHEN** se elige «Compartir imagen»
- **THEN** se abre el menú de compartir del sistema con una imagen con la fecha, la duración, el resultado y la cronología de todos los sets, y al pie el símbolo de Rotamos y «Marcador · Rotamos»

#### Scenario: PDF
- **WHEN** se elige «Compartir PDF»
- **THEN** se comparte un PDF A4 con el título «Marcador · Rotamos», la fecha y la hora, el resultado, y por cada set su duración y su cronología en tablas que no se cortan

#### Scenario: Historial
- **WHEN** se elige «Compartir historial» y se abre el enlace en otro móvil
- **THEN** se ve la ventana de fin de partido del partido, con «Estadísticas»

#### Scenario: Sin compartir archivos
- **WHEN** el navegador no puede compartir archivos y se elige «Compartir PDF»
- **THEN** el PDF se descarga

#### Scenario: Sin código todavía
- **WHEN** el partido aún no ha llegado a la nube
- **THEN** «Compartir historial» aparece deshabilitado, y la imagen y el PDF se pueden compartir

### Requirement: Tema de la imagen compartida
«Compartir imagen» MUST generar la imagen con el tema de la ventana desde la que se abre «Compartir»: en claro si la ventana está en modo claro y en oscuro si está en modo oscuro. El PDF MUST seguir siendo en blanco.

#### Scenario: Compartir desde el modo claro
- **WHEN** con la pantalla en modo claro se abre «Compartir» y se elige «Compartir imagen»
- **THEN** la imagen tiene el fondo y la tarjeta claros y el texto oscuro

#### Scenario: Compartir desde el modo oscuro
- **WHEN** con la pantalla en modo oscuro se abre «Compartir» y se elige «Compartir imagen»
- **THEN** la imagen tiene el fondo negro y la tarjeta oscura con el texto claro

#### Scenario: Mismo contenido en los dos temas
- **WHEN** se comparte la imagen en claro y en oscuro
- **THEN** los dos llevan los mismos datos y los recuadros de cada equipo conservan su color
