# Spec Delta

## ADDED Requirements

### Requirement: Peso máximo
El programa MUST permitir, de forma opcional, indicar cuánto puede pesar como máximo el vídeo final, y MUST ajustar la compresión para que no lo supere, descontando el audio y dejando un margen de seguridad. Sin peso máximo, MUST seguir usando la calidad elegida. Si el peso pedido es tan pequeño que no cabe ni el audio, MUST rechazarlo antes de empezar y decir cuál es el mínimo posible.

#### Scenario: Sin peso máximo
- **WHEN** no se indica peso máximo
- **THEN** el vídeo se genera con la calidad elegida, como hasta ahora

#### Scenario: Con peso máximo en modo rápido
- **WHEN** se pide un máximo de 2 GB en modo rápido y el vídeo dura 30 minutos
- **THEN** el resultado no pasa de 2 GB, o se queda por debajo si la imagen es sencilla, y el tiempo es parecido al de la misma calidad sin máximo

#### Scenario: Más que el original
- **WHEN** el peso máximo es mayor que el que tendría el vídeo con la calidad Alta
- **THEN** se indica que no hace falta ese margen y el vídeo no se infla hasta alcanzarlo

#### Scenario: Demasiado pequeño
- **WHEN** el máximo pedido no da ni para el audio
- **THEN** no se puede generar y se dice el peso mínimo posible

### Requirement: Modo del ajuste de peso
Con peso máximo, el programa MUST dejar elegir entre «Rápido» y «Lento», que MUST dar el mismo resultado en marcador, presentación, audio y sincronización. «Rápido» MUST generar en un solo paso, sin tardar más que sin máximo. «Lento» MUST analizar antes el vídeo entero para acercarse más al máximo, y MUST avisar de que tardará más o menos el doble.

#### Scenario: Rápido
- **WHEN** se genera en «Rápido» con un máximo de 2 GB
- **THEN** el vídeo no pasa de ese peso salvo un margen pequeño que se dice en pantalla, y puede quedar por debajo si la imagen es sencilla

#### Scenario: Lento
- **WHEN** se genera en «Lento» con un máximo de 2 GB
- **THEN** el vídeo se acerca mucho a ese peso sin pasarse

#### Scenario: Elegir
- **WHEN** se indica un peso máximo
- **THEN** se puede elegir «Rápido» o «Lento», cada uno con una explicación breve

#### Scenario: Aviso de tiempo
- **WHEN** se elige «Lento»
- **THEN** se avisa de que tardará más o menos el doble que «Rápido»

#### Scenario: Progreso en dos fases
- **WHEN** se genera un vídeo en modo «Lento»
- **THEN** el avance dice en qué fase está («Analizando el vídeo» o «Generando el vídeo») y el tiempo que queda cuenta ambas

#### Scenario: Cancelar a mitad
- **WHEN** se cancela durante el análisis o durante la generación
- **THEN** no queda ningún archivo parcial, ni el vídeo ni los de apoyo del análisis

### Requirement: Aviso de pérdida de calidad
Antes de empezar, con un peso máximo, el programa MUST estimar cuánto se va a notar la compresión a partir de los datos del vídeo (resolución, imágenes por segundo, duración y audio) y MUST decirlo con tres niveles en lenguaje llano: «sin pérdida apreciable», «se nota algo» o «se verá bastante peor». MUST dar siempre el peso estimado y NUNCA presentar el resultado como igual al original. En el último nivel MUST pedir confirmación antes de generar.

#### Scenario: Sin pérdida apreciable
- **WHEN** el máximo es de 6 GB para un set de 30 minutos en Full HD a 50 imágenes por segundo
- **THEN** se indica «sin pérdida apreciable» y no se pide confirmación

#### Scenario: Se verá bastante peor
- **WHEN** el máximo es de 2 GB para un set de 30 minutos en 4K a 50 imágenes por segundo
- **THEN** se indica «se verá bastante peor» y se pide confirmar antes de generar

#### Scenario: Cambia al cambiar el máximo
- **WHEN** se sube o baja el peso máximo
- **THEN** el aviso y el peso estimado se actualizan al momento, sin generar nada

### Requirement: Proponer bajar la resolución
Cuando el aviso sea «se verá bastante peor», el programa MUST proponer una resolución menor con la que no se notaría tanto y MUST decir cuál sería el aviso con ella. La propuesta MUST NOT aplicarse sin que la persona la acepte; si no la acepta, MUST generar con la resolución del original.

#### Scenario: Proponer Full HD
- **WHEN** el aviso para un vídeo 4K es «se verá bastante peor» y en Full HD sería «se nota algo» o mejor
- **THEN** se propone Full HD, con el nuevo aviso, y se puede aceptar o seguir con 4K

#### Scenario: Aceptar
- **WHEN** se acepta la propuesta
- **THEN** el vídeo se genera en la resolución propuesta, con el marcador a la misma proporción respecto a la imagen, y con la misma duración y velocidad

#### Scenario: No aceptar
- **WHEN** no se acepta
- **THEN** el vídeo se genera en la resolución del original y se confirma el aviso de pérdida

#### Scenario: Sin resolución más baja
- **WHEN** el vídeo ya es de 1280x720 o menos
- **THEN** no se propone bajarla y solo se avisa

## MODIFIED Requirements

### Requirement: Conservar el vídeo
El MP4, en H.264, MUST conservar resolución, relación de aspecto, orientación, velocidad, instantes de los fotogramas y duración de la grabación. La resolución es la única excepción, y solo si la persona acepta bajarla para cumplir el peso máximo. Si el proyecto tiene presentación, esta MUST ir antes, a la resolución del vídeo, y los instantes de la grabación se desplazan exactamente lo que dure.

#### Scenario: Comparar
- **WHEN** se procesa un vídeo 1920x1080 a 50 fps sin presentación
- **THEN** el resultado tiene la misma resolución, frecuencia y número de fotogramas

#### Scenario: Con presentación
- **WHEN** se procesa un vídeo de 25 minutos con 18 segundos de presentación
- **THEN** el resultado dura 25 minutos y 18 segundos y la grabación está completa

#### Scenario: Resolución reducida aceptada
- **WHEN** se acepta pasar un vídeo 3840x2160 a 50 fps a Full HD
- **THEN** el resultado mide 1920x1080, mantiene los 50 fps, el número de fotogramas, la duración, la relación de aspecto y la orientación, y el marcador conserva su posición y proporción

### Requirement: Espacio en disco
El programa MUST estimar el tamaño de salida y advertir antes de empezar si puede faltar espacio. Con peso máximo, MUST usar ese peso como tamaño de salida, más lo que ocupen los archivos de apoyo mientras dure el análisis si el modo es «Lento».

#### Scenario: Espacio justo
- **WHEN** la estimación supera el espacio libre
- **THEN** se advierte con ambas cifras

#### Scenario: Con peso máximo
- **WHEN** se pide un máximo de 2 GB y en la carpeta de destino quedan 1,5 GB
- **THEN** se advierte con ambas cifras
