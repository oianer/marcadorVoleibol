# Spec Delta

## ADDED Requirements

### Requirement: Botones con forma de botón en «Marcador»
«El vídeo no comienza con el principio del partido», «Modificar los puntos de partida» y «Restablecer» de «Atajos de teclado» MUST tener forma de botón visible (fondo de color suave, como los demás botones secundarios), para no confundirse con etiquetas.

#### Scenario: Antes del primer set
- **WHEN** se abre «Marcador» en un proyecto sin eventos
- **THEN** «El vídeo no comienza con el principio del partido» se ve como un botón, con fondo

#### Scenario: Atajos de teclado
- **WHEN** se despliega «Atajos de teclado»
- **THEN** «Restablecer» se ve como un botón, con fondo

### Requirement: Estado inicial sin separaciones de más
Al desplegar «El vídeo no comienza con el principio del partido», el estado inicial MUST NOT llevar líneas horizontales entre sus filas, salvo una entre «Equipo B» del marcador inicial y «Tiempos muertos ya pedidos», a la misma distancia de una y de otra.

#### Scenario: Desplegar
- **WHEN** se despliega el estado inicial
- **THEN** la única línea horizontal es la que separa el marcador inicial de «Tiempos muertos ya pedidos», centrada entre los dos
