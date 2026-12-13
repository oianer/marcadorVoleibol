# Spec Delta

## ADDED Requirements

### Requirement: Opciones de los sets enmarcadas
En «Sets», lo que despliega cada opción MUST verse dentro del mismo recuadro que su casilla. Los resultados de los sets anteriores MUST agruparse con un título y una fila por set, con los puntos de los dos equipos juntos. Si falta un dato o no es válido, el aviso MUST aparecer al pie del recuadro de esa opción y los campos afectados MUST marcarse.

#### Scenario: Vídeo empezado
- **WHEN** se marca «El vídeo no empieza al principio del partido»
- **THEN** el número de set, los sets ganados, el marcador y el saque aparecen dentro del mismo recuadro, debajo de la casilla

#### Scenario: Otras reglas
- **WHEN** se marca «Este partido usa otras reglas»
- **THEN** las reglas de cada set aparecen dentro del mismo recuadro, debajo de la casilla

#### Scenario: Sets anteriores
- **WHEN** se indica que el vídeo empieza en el set 3 y se eligen resultados por sets
- **THEN** aparece el grupo «Sets anteriores» con las filas «Set 1» y «Set 2», cada una con los puntos del local y del visitante

#### Scenario: Falta un resultado
- **WHEN** el resultado del set 2 está vacío
- **THEN** «Completa con números todos los campos.» aparece al pie de ese recuadro y los campos vacíos del set 2 se marcan en rojo
