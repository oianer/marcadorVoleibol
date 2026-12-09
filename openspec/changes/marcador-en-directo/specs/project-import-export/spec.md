# Spec Delta

## ADDED Requirements

### Requirement: Importar por código
La aplicación MUST permitir importar un partido anotado en directo escribiendo su código de lectura, con conexión, y MUST explicar el problema si no hay conexión, el código no existe o el partido ha caducado. Importar un ZIP MUST seguir funcionando sin conexión.

#### Scenario: Código válido
- **WHEN** se escribe el código de un partido de la nube
- **THEN** se muestran los equipos, el resultado y los sets para elegir qué importar

#### Scenario: Sin conexión
- **WHEN** se intenta importar por código sin conexión
- **THEN** se indica que hace falta conexión y no se crea ningún proyecto

#### Scenario: Partido en curso
- **WHEN** se importa un partido que aún se está anotando
- **THEN** se avisa de que se importa lo anotado hasta ese momento

### Requirement: Partido entero o por sets
Al importar un partido de la nube, la aplicación MUST permitir elegir el partido entero, que da un único proyecto, o varios sets, que dan un proyecto por set con su estado inicial: número de set, resultado de los sets anteriores y saque.

#### Scenario: Un set
- **WHEN** se importa solo el set 2 de un partido cuyo primer set acabó 25-21 para el local
- **THEN** se crea un proyecto que empieza en el set 2, con 1-0 en sets y el resultado 25-21 del set anterior, y solo los eventos del set 2

#### Scenario: Partido entero
- **WHEN** se importa el partido entero
- **THEN** se crea un proyecto con todos los sets y eventos

#### Scenario: Nombre
- **WHEN** se importan los sets 1 y 3
- **THEN** se crean dos proyectos con el nombre del partido y el número del set

### Requirement: Proyecto local tras importar
Un proyecto importado de la nube MUST ser independiente de ella: sus cambios MUST NOT enviarse a la nube, y los cambios posteriores en la nube MUST NOT modificarlo.

#### Scenario: Corregir en el escritorio
- **WHEN** se corrige un punto en el proyecto importado
- **THEN** quien sigue el partido en directo no ve el cambio

#### Scenario: Importar otra vez
- **WHEN** se importa de nuevo un partido ya importado
- **THEN** se pregunta si se reemplaza o se guarda como copia
