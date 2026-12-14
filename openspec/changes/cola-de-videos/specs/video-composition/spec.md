# Spec Delta

## MODIFIED Requirements

### Requirement: Espacio en disco
El programa MUST estimar el tamaño de salida y advertir antes de empezar si puede faltar espacio. Con peso máximo, MUST usar ese peso como tamaño de salida, más lo que ocupen los archivos de apoyo mientras dure el análisis si el modo es «Lento». Con vídeos en cola, MUST sumar los que esperan en el mismo disco y MUST volver a comprobarlo antes de empezar cada uno.

#### Scenario: Espacio justo
- **WHEN** la estimación supera el espacio libre
- **THEN** se advierte con ambas cifras

#### Scenario: Con peso máximo
- **WHEN** se pide un máximo de 2 GB y en la carpeta de destino quedan 1,5 GB
- **THEN** se advierte con ambas cifras

#### Scenario: Con otros en cola
- **WHEN** esperan en cola dos vídeos de 2 GB como máximo en el mismo disco, quedan 5 GB y se encola otro de 2 GB
- **THEN** se advierte de que los tres pueden ocupar 6 GB y quedan 5 GB libres
