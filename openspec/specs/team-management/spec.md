# team-management Specification

## Purpose

Configurar la identidad de los dos equipos (nombres, colores y escudos) que se muestra en la aplicación y en el marcador.

## Requirements

### Requirement: Datos del equipo
El sistema MUST permitir configurar en cada equipo el nombre, la abreviatura, un nombre corto opcional para el marcador de 3 caracteres como máximo y los colores principal, secundario y de texto. La etiqueta del nombre corto MUST ser «Nombre corto para marcador (opc.)» y su campo MUST ir en la misma línea. Los campos «Nombre» y «Abreviatura» MUST tener el mismo ancho.

#### Scenario: Con nombre corto
- **WHEN** el equipo tiene nombre corto y el diseño pide el nombre corto
- **THEN** el marcador muestra el nombre corto

#### Scenario: Sin nombre corto
- **WHEN** el equipo no tiene nombre corto y el diseño pide el nombre corto
- **THEN** el marcador muestra el nombre completo, en cualquier formato

#### Scenario: Más de 3 caracteres
- **WHEN** se intenta escribir «GAZT» como nombre corto
- **THEN** el campo se queda en «GAZ»

#### Scenario: Nombre corto anterior más largo
- **WHEN** se abre un proyecto con el nombre corto «Gazte»
- **THEN** se conserva y se muestra en el marcador hasta que se edite

#### Scenario: Mismo ancho
- **WHEN** se abre «Equipos»
- **THEN** los campos de «Nombre» y «Abreviatura» empiezan y terminan a la misma altura horizontal

### Requirement: Escudo del equipo
El sistema MUST permitir añadir, sustituir y eliminar el escudo de cada equipo en PNG, JPEG, WebP o SVG.

#### Scenario: Sustituir
- **WHEN** el usuario carga un escudo en un equipo que ya tenía otro
- **THEN** el nuevo reemplaza al anterior en la aplicación y en la vista previa

#### Scenario: Sin escudo
- **WHEN** un equipo no tiene escudo
- **THEN** el marcador se muestra sin hueco ni imagen rota

### Requirement: Validación de imágenes
El sistema MUST comprobar que el archivo es realmente una imagen admitida de hasta 10 MB y explicar el motivo si la rechaza.

#### Scenario: Archivo con extensión falsa
- **WHEN** el usuario carga un texto renombrado como `.png`
- **THEN** se rechaza y se conserva el escudo anterior

### Requirement: SVG seguro
El sistema MUST impedir que un escudo SVG ejecute código o cargue recursos externos, tanto en la aplicación como en el paquete exportado.

#### Scenario: SVG con script
- **WHEN** el usuario carga un SVG que contiene un script
- **THEN** el script no se ejecuta y no forma parte del escudo guardado ni exportado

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

### Requirement: Escudo antes que los colores
En «Equipos», el grupo «Escudo» MUST ir justo debajo de los nombres y antes de los colores, para que los colores se precarguen al cargar el escudo y se puedan cambiar después. Los colores MUST aparecer sin aviso ni «Deshacer». Con escudo, el selector de archivos MUST desaparecer y quedar, bajo la vista previa, «Quitar escudo» (en rojo) y «Cambiar escudo» (con el icono de una foto), del mismo tamaño.

#### Scenario: Orden de los grupos
- **WHEN** se abre «Equipos»
- **THEN** los grupos van en este orden: «Nombres», «Escudo», «Colores» y «Alineación»

#### Scenario: Escudo cargado
- **WHEN** se carga un escudo desde un archivo
- **THEN** los colores se rellenan sin aviso, desaparece el selector de archivos y quedan «Quitar escudo» y «Cambiar escudo»

#### Scenario: Cambiar escudo
- **WHEN** se pulsa «Cambiar escudo»
- **THEN** se abre la elección de archivo y el nuevo escudo sustituye al anterior con sus colores

### Requirement: Paleta del escudo
Si el equipo tiene escudo, junto a sus colores MUST verse una paleta con los colores del escudo, hasta seis, de más a menos representativos, que se puedan aplicar al principal, al secundario o al texto con un toque, con el teclado y con un nombre accesible.

#### Scenario: Elegir de la paleta
- **WHEN** se toca el tercer color de la paleta con el principal seleccionado
- **THEN** ese color pasa a ser el principal

#### Scenario: Sin escudo
- **WHEN** el equipo no tiene escudo
- **THEN** no se muestra la paleta

### Requirement: Equipos que se distinguen
Los colores principales de los dos equipos MUST distinguirse a simple vista. Si el principal sugerido para un equipo se parece demasiado al del otro, el sistema MUST usar el siguiente color del escudo que se distinga y, si no hay ninguno, aclarar u oscurecer el sugerido hasta que se distinga, sin avisar. Cambia solo el equipo cuyo escudo se acaba de cargar.

#### Scenario: Dos equipos rojos
- **WHEN** el local es rojo y se carga para el visitante un escudo rojo y blanco
- **THEN** el principal del visitante es blanco, el secundario rojo y el local no cambia

#### Scenario: Sin alternativa en el escudo
- **WHEN** el local es azul oscuro y el escudo del visitante solo tiene un azul parecido
- **THEN** el principal del visitante es ese azul aclarado hasta distinguirse y queda aclarado hasta distinguirse

### Requirement: Aviso de colores parecidos
Si los colores principales de los dos equipos se parecen demasiado, por haberlos elegido a mano o en un proyecto existente, el sistema MUST avisar en «Equipos» y ofrecer «Diferenciar», que cambia el visitante con la regla de equipos que se distinguen.

#### Scenario: Elegidos a mano
- **WHEN** se elige a mano para el visitante el mismo verde que tiene el local
- **THEN** se avisa de que los colores de los equipos se parecen, con «Diferenciar»

#### Scenario: Diferenciar
- **WHEN** se pulsa «Diferenciar»
- **THEN** cambian los colores del visitante y desaparece el aviso

### Requirement: Proyectos existentes
Abrir un proyecto existente MUST NOT cambiar sus colores. «Tomar colores del escudo» MUST ofrecerse solo si el equipo tiene escudo y sus colores ya no son los que sugiere el escudo; al aplicarlo desaparece.

#### Scenario: Abrir un proyecto antiguo
- **WHEN** se abre un proyecto creado antes de este cambio con escudos y colores distintos a los del escudo
- **THEN** sus colores son los mismos y se ofrece «Tomar colores del escudo»

#### Scenario: Colores precargados
- **WHEN** se carga un escudo y no se tocan los colores
- **THEN** no se ofrece «Tomar colores del escudo»

#### Scenario: Colores cambiados
- **WHEN** tras cargar el escudo se cambia un color a mano
- **THEN** se ofrece «Tomar colores del escudo»

### Requirement: Título de los colores sugeridos
La fila con los colores sacados del escudo MUST titularse «Sugerencias».

#### Scenario: Escudo cargado
- **WHEN** se carga un escudo con varios colores
- **THEN** sobre sus colores se lee «Sugerencias» y no «Del escudo»

### Requirement: Recuadro de la alineación
En «Equipos», la alineación de cada equipo MUST ir en su propio recuadro blanco desde el principio, como los demás grupos, aunque aún no tenga a nadie, con «Añadir a la alineación» dentro.

#### Scenario: Sin nadie
- **WHEN** se abre «Equipos» en un proyecto nuevo
- **THEN** «Alineación» se ve en un recuadro blanco con «Añadir a la alineación» dentro, igual que cuando ya tiene a alguien
