# Spec Delta

## ADDED Requirements

### Requirement: Elementos centrados en la altura
En cada fila del marcador, las mayúsculas del nombre, el indicador de saque y las cifras de sets y puntos MUST estar centrados en la altura de la fila, en los dos formatos, se muestren o no las marcas de tiempos muertos. El escudo MUST estar centrado junto con las marcas que lleve debajo, como un bloque.

#### Scenario: Con marcas
- **WHEN** se muestran las marcas de tiempos muertos
- **THEN** el nombre, el saque y las cifras están en el centro de la altura, y el escudo algo más arriba, con sus marcas debajo

#### Scenario: Los dos equipos en horizontal
- **WHEN** solo un equipo tiene escudo
- **THEN** los nombres, el saque y las cifras de ambos siguen centrados en la altura

#### Scenario: Tamaños distintos
- **WHEN** se cambian los tamaños de números, nombres o escudos
- **THEN** siguen centrados y nada se sale del marcador ni se solapa

### Requirement: Marcas centradas bajo el escudo
Las marcas de tiempos muertos MUST ir debajo del escudo de su equipo, con el grupo de marcas centrado respecto a él y sin salirse de la zona del equipo. Si el escudo no se ve, MUST centrarse bajo el nombre y, sin nombre, en lo que quede de ese equipo.

#### Scenario: Horizontal
- **WHEN** el horizontal muestra los escudos
- **THEN** las marcas de A y de B, este en espejo, están centradas bajo su escudo

#### Scenario: Apilado
- **WHEN** el apilado muestra los escudos
- **THEN** las marcas están centradas bajo el escudo, no pegadas a la izquierda

#### Scenario: Sin escudo
- **WHEN** un equipo no tiene escudo o se oculta
- **THEN** sus marcas están centradas bajo su nombre

#### Scenario: Muchas marcas y escudo pequeño
- **WHEN** el máximo es 5 y el escudo es pequeño
- **THEN** las marcas se reducen hasta caber, centradas
