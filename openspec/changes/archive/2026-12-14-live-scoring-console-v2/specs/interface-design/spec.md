# Spec Delta

## MODIFIED Requirements

### Requirement: Modo claro y oscuro
La interfaz MUST seguir el tema claro u oscuro del sistema operativo, en el navegador y en el `.exe`. La vista previa del marcador MUST verse siempre en oscuro. Las pantallas de anotar y de seguir un partido MUST verse en claro por defecto, con cualquier tema del sistema, y MUST ofrecer un botón para pasar a oscuro y volver a claro; la elección MUST recordarse en cada dispositivo y valer para ambas pantallas.

#### Scenario: Sistema en oscuro
- **WHEN** Windows está en modo oscuro y se abre el `.exe`
- **THEN** el fondo es negro, las tarjetas gris muy oscuro y el texto blanco

#### Scenario: Sistema en claro
- **WHEN** el móvil está en modo claro y se abre la portada de la web
- **THEN** el fondo es gris claro y las tarjetas blancas

#### Scenario: Anotar por primera vez
- **WHEN** el móvil está en modo oscuro y se anota un partido por primera vez en él
- **THEN** la pantalla de anotar se ve en claro, con un icono de luna bajo «Volver»

#### Scenario: Pasar a oscuro
- **WHEN** en la pantalla de anotar se toca la luna
- **THEN** la pantalla pasa a oscuro y el icono pasa a ser un sol, que la devuelve a claro

#### Scenario: Se recuerda
- **WHEN** se ha pasado a oscuro al anotar y luego se sigue un partido en el mismo móvil
- **THEN** la pantalla de seguir también se ve en oscuro, con el sol para volver a claro
