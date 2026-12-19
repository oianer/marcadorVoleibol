# sponsor-library Specification

## Purpose

Guardar en la aplicación, una sola vez, los patrocinadores de un club o torneo para usarlos en cualquier proyecto y llevarlos a otro equipo.

## Requirements

### Requirement: Alta de un patrocinador
El sistema MUST permitir añadir a la biblioteca un patrocinador con nombre, logo y un lema opcional de hasta 80 caracteres. El logo MUST admitirse en PNG, JPEG, WebP o SVG, de hasta 10 MB, con la misma validación y protección del SVG que los escudos.

#### Scenario: Alta completa
- **WHEN** se añade «Panadería Goxua» con su logo en SVG y el lema «Pan de siempre»
- **THEN** aparece en la biblioteca con su logo y está disponible en todos los proyectos

#### Scenario: Sin nombre
- **WHEN** se intenta guardar un patrocinador sin nombre
- **THEN** se rechaza y se explica

#### Scenario: Logo no válido
- **WHEN** el logo es un texto renombrado como `.png`
- **THEN** se rechaza, se explica y no se guarda

### Requirement: Editar y quitar
El sistema MUST permitir cambiar el nombre, el logo y el lema de un patrocinador, y quitarlo de la biblioteca. Los proyectos MUST conservar su propia copia de los patrocinadores que usan, de modo que editar o quitar uno de la biblioteca no cambie ningún proyecto.

#### Scenario: Quitar uno en uso
- **WHEN** se quita de la biblioteca un patrocinador que usa un proyecto
- **THEN** se avisa de cuántos proyectos lo usan y, si se confirma, esos proyectos lo conservan

#### Scenario: Logo nuevo
- **WHEN** se cambia el logo de un patrocinador en la biblioteca
- **THEN** los proyectos que lo usan ofrecen «Actualizar desde la biblioteca» y no cambian hasta pulsarlo

### Requirement: Llevar la biblioteca a otro equipo
El sistema MUST permitir exportar la biblioteca a un archivo e importarla en otra instalación, en la web o en la aplicación de escritorio. Al importar, los patrocinadores con el mismo nombre MUST NOT duplicarse: se pregunta si sustituirlos o conservar los dos.

#### Scenario: De la web al ordenador
- **WHEN** se exporta la biblioteca en la web y se importa en la aplicación de escritorio
- **THEN** aparecen los mismos patrocinadores con sus logos y lemas

#### Scenario: Repetido
- **WHEN** se importa un archivo con un patrocinador que ya existe con ese nombre
- **THEN** se pregunta «Sustituir» o «Conservar los dos»

#### Scenario: Archivo no válido
- **WHEN** se importa un archivo que no es una biblioteca de patrocinadores
- **THEN** se rechaza, se explica y la biblioteca no cambia

### Requirement: Patrocinadores de un proyecto importado
Al importar un proyecto con patrocinadores que no están en la biblioteca, el sistema MUST conservarlos en el proyecto y MUST ofrecer añadirlos a la biblioteca.

#### Scenario: Proyecto de otro equipo
- **WHEN** se importa un proyecto con dos patrocinadores que no están en la biblioteca
- **THEN** el proyecto los muestra y se ofrece «Añadir a la biblioteca»

### Requirement: Acceso a la biblioteca desde el inicio
El botón «Patrocinadores» de las pantallas de inicio (la portada de la web y la de partidos disputados) MUST verse solo si la biblioteca tiene algún patrocinador. Con la biblioteca vacía, MUST llegarse a ella desde «Patrocinadores» de un proyecto, con «Añadir el primero».

#### Scenario: Biblioteca vacía
- **WHEN** se abre la aplicación sin ningún patrocinador en la biblioteca
- **THEN** no se ve el botón «Patrocinadores» en el inicio

#### Scenario: Primer patrocinador
- **WHEN** desde «Patrocinadores» de un proyecto se añade el primero a la biblioteca y se vuelve al inicio
- **THEN** se ve el botón «Patrocinadores»

#### Scenario: Se quita el último
- **WHEN** se quita de la biblioteca el único patrocinador y se vuelve al inicio
- **THEN** el botón deja de verse
