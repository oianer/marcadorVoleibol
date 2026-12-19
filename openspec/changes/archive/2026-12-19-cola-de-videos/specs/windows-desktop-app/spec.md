# Spec Delta

## MODIFIED Requirements

### Requirement: Cancelar
El programa MUST permitir cancelar el vídeo en marcha, deteniendo FFmpeg y borrando solo sus propios temporales. Cerrar la ventana MUST cancelar el vídeo en marcha de la misma forma y conservar en la cola los que esperaban, como dice «Cerrar con trabajos en cola».

#### Scenario: Cancelar
- **WHEN** el usuario cancela
- **THEN** no quedan procesos ni temporales, y los demás archivos siguen intactos

#### Scenario: Cerrar la ventana
- **WHEN** se cierra la ventana mientras se genera un vídeo y se confirma
- **THEN** no quedan procesos ni temporales y el vídeo vuelve a la cola, en pausa

### Requirement: Generar desde el proyecto
La aplicación MUST generar el vídeo a partir del proyecto abierto, tal como está al pulsar generar, permitiendo elegir la calidad o, en su lugar, un peso máximo, y la carpeta de destino, que por defecto es la del vídeo. Si ya se está generando otro, MUST ponerlo en cola en lugar de impedirlo.

#### Scenario: Seguir trabajando
- **WHEN** el usuario cambia de sección o edita el proyecto mientras se genera
- **THEN** el proceso continúa, sin incluir esos cambios

#### Scenario: Uno cada vez
- **WHEN** se está generando un vídeo y se pide otro
- **THEN** no se generan dos a la vez: el nuevo queda en cola y empieza al acabar el anterior

#### Scenario: Falta algo
- **WHEN** hay eventos sin tiempo o no hay vídeo elegido
- **THEN** no se puede generar ni poner en cola, y se indica qué falta

#### Scenario: Confirmar antes de empezar
- **WHEN** con peso máximo el aviso es «se verá bastante peor» y no se ha aceptado bajar la resolución
- **THEN** antes de empezar o de ponerlo en cola se pregunta si se quiere continuar
