# Spec Delta

## ADDED Requirements

### Requirement: Colores sugeridos por el escudo
Al cargar o sustituir el escudo de un equipo, el sistema MUST rellenar sus colores con los del escudo: como principal, el color más representativo, sin contar el fondo transparente; como secundario, otro color del escudo que se distinga del principal; y como texto, blanco o negro, el que mejor se lea sobre el principal. Los colores MUST poderse cambiar después.

#### Scenario: Escudo rojo y amarillo
- **WHEN** se carga un escudo mayoritariamente rojo con detalles amarillos sobre fondo transparente
- **THEN** el principal es rojo, el secundario amarillo y el texto blanco, y el marcador los usa si el diseño toma los colores de los equipos

#### Scenario: Escudo con fondo blanco
- **WHEN** el escudo es un JPEG azul sobre un fondo blanco que llega a los bordes
- **THEN** el principal es azul y el blanco del fondo no se toma como principal

#### Scenario: Escudo en blanco y negro
- **WHEN** el escudo solo tiene negro y blanco
- **THEN** el principal es negro, el secundario blanco y el texto blanco

#### Scenario: Cambiar después
- **WHEN** tras cargar el escudo se elige otro principal en el selector
- **THEN** se guarda el elegido y el escudo no vuelve a cambiarlo

#### Scenario: Quitar el escudo
- **WHEN** se quita el escudo
- **THEN** los colores se quedan como estaban

### Requirement: Deshacer los colores sugeridos
Tras rellenar los colores desde el escudo, el sistema MUST mostrar un aviso breve «Colores tomados del escudo» con «Deshacer», que devuelve los colores anteriores sin quitar el escudo.

#### Scenario: Deshacer
- **WHEN** se carga un escudo sobre un equipo con colores elegidos a mano y se pulsa «Deshacer»
- **THEN** vuelven los colores elegidos a mano y el escudo nuevo se conserva

### Requirement: Paleta del escudo
Si el equipo tiene escudo, junto a sus colores MUST verse una paleta con los colores del escudo, hasta seis, de más a menos representativos, que se puedan aplicar al principal, al secundario o al texto con un toque, con el teclado y con un nombre accesible.

#### Scenario: Elegir de la paleta
- **WHEN** se toca el tercer color de la paleta con el principal seleccionado
- **THEN** ese color pasa a ser el principal

#### Scenario: Sin escudo
- **WHEN** el equipo no tiene escudo
- **THEN** no se muestra la paleta

### Requirement: Equipos que se distinguen
Los colores principales de los dos equipos MUST distinguirse a simple vista. Si el principal sugerido para un equipo se parece demasiado al del otro, el sistema MUST usar el siguiente color del escudo que se distinga y, si no hay ninguno, aclarar u oscurecer el sugerido hasta que se distinga, diciéndolo en el aviso. Cambia solo el equipo cuyo escudo se acaba de cargar.

#### Scenario: Dos equipos rojos
- **WHEN** el local es rojo y se carga para el visitante un escudo rojo y blanco
- **THEN** el principal del visitante es blanco, el secundario rojo y el local no cambia

#### Scenario: Sin alternativa en el escudo
- **WHEN** el local es azul oscuro y el escudo del visitante solo tiene un azul parecido
- **THEN** el principal del visitante es ese azul aclarado hasta distinguirse y el aviso dice que se ha aclarado para diferenciarlo

### Requirement: Aviso de colores parecidos
Si los colores principales de los dos equipos se parecen demasiado, por haberlos elegido a mano o en un proyecto existente, el sistema MUST avisar en «Equipos» y ofrecer «Diferenciar», que cambia el visitante con la regla de equipos que se distinguen.

#### Scenario: Elegidos a mano
- **WHEN** se elige a mano para el visitante el mismo verde que tiene el local
- **THEN** se avisa de que los colores de los equipos se parecen, con «Diferenciar»

#### Scenario: Diferenciar
- **WHEN** se pulsa «Diferenciar»
- **THEN** cambian los colores del visitante y desaparece el aviso

### Requirement: Proyectos existentes
Abrir un proyecto existente MUST NOT cambiar sus colores. En cada equipo con escudo MUST ofrecerse «Tomar colores del escudo», que aplica las sugerencias con su aviso y «Deshacer».

#### Scenario: Abrir un proyecto antiguo
- **WHEN** se abre un proyecto creado antes de este cambio con escudos
- **THEN** sus colores son los mismos y se ofrece «Tomar colores del escudo»
