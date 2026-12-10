# Spec Delta

## ADDED Requirements

### Requirement: Botón Importar marcador
Las pestañas «Marcador» y «Cronología» MUST ofrecer, junto a «Modificar diseño», un botón «Importar marcador» con icono de importación, que despliegue en la misma pantalla la importación desde un ZIP y desde un partido en directo, y la pliegue al volver a pulsarlo.

#### Scenario: Desplegar
- **WHEN** se pulsa «Importar marcador» en «Marcador» o en «Cronología»
- **THEN** se ven la elección de un archivo ZIP y el campo del partido en directo, sin cambiar de pestaña

#### Scenario: Plegar
- **WHEN** se vuelve a pulsar «Importar marcador»
- **THEN** la importación se oculta

#### Scenario: Escribir en el campo
- **WHEN** con el vídeo abierto se escribe o se pega en el campo del partido
- **THEN** el texto entra en el campo y no actúan los atajos de anotar ni los del vídeo

### Requirement: Importar en el proyecto abierto
Importar desde «Importar marcador» MUST sustituir la anotación del proyecto abierto (eventos, estado inicial y reglas) y MUST NOT crear otro proyecto ni cambiar los datos del partido, el diseño del marcador, las pantallas de presentación, el vídeo, los escudos o las alineaciones.

#### Scenario: Diseño ya preparado
- **WHEN** en un proyecto con diseño, escudos y vídeo propios y sin puntos se importa un partido anotado en la web
- **THEN** el mismo proyecto muestra el resultado importado con su diseño, sus escudos y su vídeo

#### Scenario: Desde un ZIP
- **WHEN** se importa en el proyecto un ZIP exportado de otro proyecto con puntos anotados
- **THEN** el proyecto toma sus eventos, con los tiempos que traigan, y conserva su diseño

#### Scenario: ZIP sin anotación
- **WHEN** se elige un ZIP válido que no tiene ningún evento
- **THEN** se avisa de que no tiene nada anotado y el proyecto no cambia

#### Scenario: ZIP no válido
- **WHEN** se elige un archivo dañado o que no es un paquete
- **THEN** se explica el problema y el proyecto no cambia

#### Scenario: Situar en el vídeo
- **WHEN** se importa en el proyecto un partido en directo y se sitúa su primer punto en el vídeo
- **THEN** los demás eventos se colocan según la hora a la que se anotaron

### Requirement: Confirmar la importación en el proyecto
Antes de cambiar el proyecto, la aplicación MUST pedir confirmación mostrando qué equipo importado corresponde a cada equipo del proyecto, con la opción de intercambiarlos y la de usar los nombres y colores importados. Si ya hay eventos, MUST avisar de que se sustituyen y no se puede deshacer.

#### Scenario: Conservar los equipos
- **WHEN** se confirma sin marcar el uso de nombres y colores
- **THEN** el proyecto conserva nombres, abreviaturas y colores de sus equipos

#### Scenario: Traer nombres y colores
- **WHEN** se confirma marcando el uso de nombres y colores
- **THEN** los equipos del proyecto toman el nombre, la abreviatura y los colores importados, y conservan escudos y alineaciones

#### Scenario: Valor propuesto
- **WHEN** los dos equipos del proyecto siguen llamándose «Equipo A» y «Equipo B»
- **THEN** el uso de nombres y colores aparece marcado, y en cualquier otro caso, sin marcar

#### Scenario: Equipos cambiados de lado
- **WHEN** se confirma con los equipos intercambiados
- **THEN** los puntos, sets, saques y tiempos muertos del equipo local importado son del equipo B del proyecto, y al revés

#### Scenario: Cancelar
- **WHEN** se cancela la confirmación
- **THEN** el proyecto no cambia

### Requirement: Un set o el partido entero en el proyecto
Al importar en un proyecto abierto un partido en directo, la aplicación MUST permitir elegir el partido entero o un solo set, con su estado inicial.

#### Scenario: Un set
- **WHEN** se importa en el proyecto el set 2 de un partido cuyo primer set acabó 25-21
- **THEN** el proyecto empieza en el set 2, con el 25-21 del set anterior, y solo tiene los eventos del set 2

## MODIFIED Requirements

### Requirement: Importar por código
La aplicación MUST permitir importar un partido anotado en directo escribiendo en un único campo su código de lectura o su enlace para seguirlo, con conexión, y MUST explicar el problema si el texto no es ninguno de los dos, no hay conexión, el código no existe o el partido ha caducado. El botón «Buscar» MUST estar centrado en esa zona. Importar un ZIP MUST seguir funcionando sin conexión.

#### Scenario: Código válido
- **WHEN** se escribe el código de un partido de la nube
- **THEN** se muestran los equipos, el resultado y los sets para elegir qué importar

#### Scenario: Enlace para seguir
- **WHEN** se pega `https://marcador.rotamos.es/v/K7M3QX` o el mismo enlace con `#/ver/K7M3QX`
- **THEN** se busca el partido `K7M3QX`, igual que al escribir el código

#### Scenario: Enlace para anotar
- **WHEN** se pega el enlace para anotar el partido
- **THEN** se indica que hace falta el código o el enlace para seguirlo, y no se consulta al servidor

#### Scenario: Texto no válido
- **WHEN** se escribe un texto que no es un código ni contiene un enlace para seguir un partido
- **THEN** se explica qué se puede escribir y no se consulta al servidor

#### Scenario: Sin conexión
- **WHEN** se intenta importar por código sin conexión
- **THEN** se indica que hace falta conexión y no se crea ningún proyecto

#### Scenario: Partido en curso
- **WHEN** se importa un partido que aún se está anotando
- **THEN** se avisa de que se importa lo anotado hasta ese momento
