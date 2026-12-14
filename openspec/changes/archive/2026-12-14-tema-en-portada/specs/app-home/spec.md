# Spec Delta

## ADDED Requirements

### Requirement: Tema de la portada
La portada de la web MUST ofrecer, arriba a la derecha de la cabecera y en la fila del logotipo y «Marcador», un botón con un sol o una luna que cambie entre claro y oscuro, con el icono del tema al que se pasa. La portada MUST verse en el tema elegido en el dispositivo, claro mientras no se elija otro.

#### Scenario: Elegir oscuro en la portada
- **WHEN** en la portada, en claro, se pulsa la luna
- **THEN** la portada pasa a oscuro y el botón muestra el sol

#### Scenario: Sin elección previa
- **WHEN** se abre la portada con el sistema en oscuro y sin haber elegido tema
- **THEN** la portada se ve en claro

#### Scenario: En el ejecutable
- **WHEN** se abre el `.exe`
- **THEN** la cabecera no ofrece el botón y la pantalla sigue el tema del sistema

### Requirement: Tema compartido con el marcador
El formulario de partido nuevo MUST ofrecer el mismo botón que la portada y verse en el tema elegido. Anotar y seguir MUST abrirse con el tema elegido en la portada, aunque se hubiera cambiado dentro de ellos antes, y MUST seguir ofreciendo su propio botón; lo que se cambie allí MUST verse también al volver a la portada.

#### Scenario: Entrar en el marcador
- **WHEN** se elige oscuro en la portada y se pulsa «Anotar un partido en directo» o se sigue un partido
- **THEN** la pantalla se abre en oscuro

#### Scenario: Formulario de partido nuevo
- **WHEN** se elige oscuro en la portada y se pulsa «Anotar un partido en directo»
- **THEN** el formulario del partido nuevo se ve en oscuro y su cabecera ofrece el mismo botón

#### Scenario: Cambiar dentro del marcador
- **WHEN** dentro de anotar se pasa a claro y se vuelve a la portada
- **THEN** la portada se ve en claro
