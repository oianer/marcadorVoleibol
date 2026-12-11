# Spec Delta

## ADDED Requirements

### Requirement: Columna central en horizontal
En un móvil en horizontal, lo que queda entre las dos zonas de equipo (el set en curso, el intercambiar, «Deshacer», «Rehacer» y, cuando toca, «Cerrar set») MUST quedar centrado en vertical en el espacio entre la franja de arriba y el borde inferior de la ventana, con o sin avisos.

#### Scenario: Partido en curso
- **WHEN** se anota en horizontal a 640 × 360
- **THEN** el grupo tiene la misma distancia a la franja de arriba que al borde inferior de la ventana

#### Scenario: Con avisos
- **WHEN** aparece un aviso («Sincronizado», un error de guardado…)
- **THEN** el grupo no se mueve

### Requirement: Partido terminado en horizontal
En un móvil en horizontal, con el partido terminado, la ventana de fin de partido MUST ocupar todo el ancho y «Deshacer» y «Volver» MUST ir en una fila debajo del marcador final, en la parte inferior de la ventana. El título «Partido terminado» MUST ir en la franja de arriba, entre los botones de la izquierda (volver y tema) y los de la derecha (ajustes y compartir), en lugar del resultado en sets, y MUST NOT repetirse en la ventana.

#### Scenario: Botones bajo el resultado
- **WHEN** termina el partido con el móvil en horizontal
- **THEN** «Deshacer» y «Volver» están en una fila, debajo del marcador final y pegados al borde inferior, y no hay columna a la derecha

#### Scenario: Título arriba
- **WHEN** termina el partido con el móvil en horizontal
- **THEN** «Partido terminado» está en la franja, entre el tema y los ajustes, y la ventana empieza directamente por los recuadros de los equipos

#### Scenario: En vertical
- **WHEN** termina el partido con el móvil en vertical
- **THEN** el título sigue dentro de la ventana y no cambia nada

### Requirement: Pantalla completa en horizontal
En un móvil en horizontal, donde el navegador permita la pantalla completa, la pantalla de anotar MUST ofrecer un botón «Maximizar», a la derecha de la franja de arriba, después de «Compartir», que ponga la web a pantalla completa y oculte la barra de direcciones; en pantalla completa MUST mostrar «Minimizar», que la deshaga. El botón MUST NOT solaparse con ningún otro, tampoco con la barra de direcciones visible (ventana de 300 px de alto o menos). Donde el navegador no la permita, el botón MUST NOT aparecer. En vertical y en el ordenador MUST NOT aparecer.

#### Scenario: Maximizar
- **WHEN** en Chrome de Android, en horizontal, se pulsa «Maximizar»
- **THEN** la web ocupa toda la pantalla y el botón pasa a «Minimizar»

#### Scenario: Minimizar
- **WHEN** en pantalla completa se pulsa «Minimizar»
- **THEN** vuelve la barra de direcciones y el botón dice «Maximizar»

#### Scenario: Ventana baja
- **WHEN** la barra de direcciones está visible y la ventana mide 300 px de alto en horizontal
- **THEN** el botón de pantalla completa no se solapa con ningún otro

#### Scenario: Ordenador
- **WHEN** se anota en una ventana ancha y alta de ordenador
- **THEN** no hay botón de pantalla completa

#### Scenario: iPhone
- **WHEN** se anota en Safari de iPhone
- **THEN** no hay botón de pantalla completa

#### Scenario: Partido terminado
- **WHEN** termina el partido con el móvil en horizontal
- **THEN** el botón sigue disponible en la franja, y el título «Partido terminado» sigue centrado en la ventana
