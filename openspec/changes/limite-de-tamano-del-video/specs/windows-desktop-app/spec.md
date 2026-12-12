# Spec Delta

## ADDED Requirements

### Requirement: Peso máximo en la pantalla de vídeo
La sección «Vídeo» MUST ofrecer, en el recuadro «Vídeo con marcador» y debajo de la calidad, un campo opcional «Peso máximo» con su unidad, apagado por defecto. Al rellenarlo MUST mostrar la elección «Rápido» o «Lento», el peso estimado y cuánto se notará la compresión, sin términos técnicos, y la calidad MUST quedar apartada. Lo elegido MUST recordarse por proyecto en ese equipo, como la calidad, y MUST NOT incluirse en la copia de seguridad.

#### Scenario: Sin peso máximo
- **WHEN** se abre «Vídeo» sin haber elegido peso máximo
- **THEN** solo se ve el campo «Peso máximo» vacío y el resto de la pantalla es el de siempre

#### Scenario: Con peso máximo
- **WHEN** se escribe 2 GB en «Peso máximo»
- **THEN** aparecen «Rápido» y «Lento», el peso estimado y el aviso de cuánto se notará, y la calidad queda apartada

#### Scenario: Valor no válido
- **WHEN** se escribe un texto que no es un número o un peso menor del mínimo posible
- **THEN** se indica qué falta y no se puede generar

#### Scenario: Volver otro día
- **WHEN** se cierra la aplicación y se reabre el proyecto
- **THEN** siguen elegidos el peso máximo y el modo

#### Scenario: Aceptar bajar la resolución
- **WHEN** el aviso es «se verá bastante peor» y hay propuesta de resolución menor
- **THEN** la pantalla la muestra con el peso y el aviso resultantes y ofrece «Usar esa resolución» y «Dejar como está»

## MODIFIED Requirements

### Requirement: Generar desde el proyecto
La aplicación MUST generar el vídeo a partir del proyecto abierto, tal como está al pulsar generar, permitiendo elegir la calidad o, en su lugar, un peso máximo, y la carpeta de destino, que por defecto es la del vídeo.

#### Scenario: Seguir trabajando
- **WHEN** el usuario cambia de sección o edita el proyecto mientras se genera
- **THEN** el proceso continúa, sin incluir esos cambios

#### Scenario: Uno cada vez
- **WHEN** se está generando un vídeo
- **THEN** no se puede iniciar otro

#### Scenario: Falta algo
- **WHEN** hay eventos sin tiempo o no hay vídeo elegido
- **THEN** no se puede generar y se indica qué falta

#### Scenario: Confirmar antes de empezar
- **WHEN** con peso máximo el aviso es «se verá bastante peor» y no se ha aceptado bajar la resolución
- **THEN** antes de empezar se pregunta si se quiere continuar

### Requirement: Pantalla de vídeo
La sección «Vídeo» MUST mostrar el vídeo del partido con el botón de elegirlo en su misma línea y, debajo, un recuadro «Vídeo con marcador» con la carpeta de destino junto al botón de cambiarla, el nombre del vídeo en otra línea, la calidad y el peso máximo opcional. «Generar vídeo» MUST ir debajo, fuera del recuadro.

#### Scenario: Preparar el vídeo
- **WHEN** se abre «Vídeo» con un vídeo elegido
- **THEN** se ven el vídeo y «Elegir otro vídeo…», después «Vídeo con marcador» y, debajo, «Generar vídeo»
