# Spec Delta

## MODIFIED Requirements

### Requirement: Seguir en directo
Con el código de lectura, el sistema MUST mostrar los nombres y colores de los equipos, el marcador del set, los sets ganados, los tiempos muertos pedidos en el set y el saque, y actualizarlos solos en pocos segundos, incluidos los cambios de nombres, colores y reglas que haga quien anota.

#### Scenario: Punto anotado
- **WHEN** quien anota suma un punto con conexión
- **THEN** quien sigue el partido lo ve en menos de 10 segundos sin recargar

#### Scenario: Partido terminado
- **WHEN** el partido ha terminado
- **THEN** se muestra el resultado final y los resultados de cada set

#### Scenario: Cambio de nombre o color
- **WHEN** quien anota cambia el nombre o el color de un equipo con conexión
- **THEN** quien sigue el partido lo ve en menos de 10 segundos sin recargar

#### Scenario: Tiempos muertos del set
- **WHEN** quien anota pone 3 tiempos muertos por equipo en el set en curso
- **THEN** quien sigue el partido ve tres marcas por equipo

#### Scenario: Posiciones intercambiadas
- **WHEN** quien anota intercambia la posición de los equipos en su pantalla
- **THEN** quien sigue el partido los sigue viendo en el mismo orden

#### Scenario: Partido guardado antes
- **WHEN** se sigue un partido que se guardó en la nube antes de que se pudieran cambiar las reglas
- **THEN** se muestra con las reglas por defecto de su formato
