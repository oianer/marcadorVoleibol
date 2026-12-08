# Spec Delta

## ADDED Requirements

### Requirement: Elementos a la misma altura
En cada fila del marcador, el centro del escudo, de las mayúsculas del nombre, del indicador de saque y de las cifras de sets y puntos MUST estar a la misma altura, en los dos formatos, se muestren o no las marcas de tiempos muertos.

#### Scenario: Con marcas
- **WHEN** se muestran las marcas de tiempos muertos
- **THEN** el nombre y el saque están a la misma altura que los puntos

#### Scenario: Los dos equipos en horizontal
- **WHEN** solo un equipo tiene escudo
- **THEN** los nombres, el saque y las cifras de ambos siguen a la misma altura

#### Scenario: Tamaños distintos
- **WHEN** se cambian los tamaños de números, nombres o escudos
- **THEN** siguen alineados y nada se sale del marcador ni se solapa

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
