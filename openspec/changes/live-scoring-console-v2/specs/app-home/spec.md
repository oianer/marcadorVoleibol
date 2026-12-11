# Spec Delta

## MODIFIED Requirements

### Requirement: Partidos anteriores al anotar
Si en el dispositivo hay partidos anotados, la pantalla de anotar MUST ofrecer «Partidos anteriores» entre el formulario y el botón «Volver», plegado de entrada, y al desplegarlo MUST permitir continuarlos y eliminarlos con confirmación. Si no hay ninguno, MUST NOT aparecer. Un partido que la nube ya no tiene (caducado o borrado) MUST NOT aparecer y MUST eliminarse del dispositivo; sin conexión se muestran todos.

#### Scenario: Continuar
- **WHEN** hay un partido a medias y se despliega «Partidos anteriores»
- **THEN** aparece con su opción de continuar

#### Scenario: Eliminar el último
- **WHEN** se elimina el único partido que quedaba
- **THEN** «Partidos anteriores» desaparece

#### Scenario: Ninguno
- **WHEN** no hay partidos en el dispositivo
- **THEN** solo se ven el formulario y «Volver»

#### Scenario: Caducado en la nube
- **WHEN** un partido guardado en el dispositivo ya no está en la nube
- **THEN** no aparece en «Partidos anteriores» y se elimina del dispositivo

#### Scenario: Sin conexión
- **WHEN** se abre la pantalla de anotar sin conexión
- **THEN** aparecen todos los partidos del dispositivo
