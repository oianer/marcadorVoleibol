# Spec Delta

## ADDED Requirements

### Requirement: Colores de los equipos al seguir
Al seguir un partido, el resultado en sets MUST mostrar los sets ganados de cada equipo en un recuadro de su color, en el mismo orden que sus tarjetas y distinguible del fondo en claro y en oscuro. Cuando el color de un equipo sea claro, de modo que el texto sobre él se lea mejor en negro que en blanco, todos los elementos de su tarjeta MUST mostrarse en tonos oscuros, incluidos el borde y la pastilla de quien saca.

#### Scenario: Resultado en sets
- **WHEN** se sigue un partido que va 2-1 entre un equipo azul y uno rojo
- **THEN** la cabecera muestra «Sets», un 2 en un recuadro azul y un 1 en un recuadro rojo

#### Scenario: Equipo blanco que saca
- **WHEN** se sigue un partido y saca un equipo blanco
- **THEN** su tarjeta tiene el borde oscuro y «Saque» en una pastilla oscura con letra clara
