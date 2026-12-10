# Spec Delta

## Purpose

Presentar la aplicación con la marca Rotamos y llevar desde la portada a cada tarea: anotar en directo, seguir un partido o hacer el marcador de un partido ya disputado.

## ADDED Requirements

### Requirement: Nombre y marca
La aplicación MUST llamarse «Marcador» en todo lo que lee la persona usuaria y MUST mostrar el logotipo de Rotamos junto a ese nombre en la cabecera. El cambio MUST NOT hacer perder proyectos ni partidos guardados con el nombre anterior.

#### Scenario: Cabecera
- **WHEN** se abre la web o el `.exe`
- **THEN** arriba se ven el logotipo de Rotamos y «Marcador», y en ningún texto aparece «VolleyScore» salvo en nombres de archivos y carpetas

#### Scenario: Datos anteriores
- **WHEN** quien tenía proyectos guardados abre la versión nueva
- **THEN** los conserva todos

### Requirement: Icono de Rotamos
La web MUST usar el icono de Rotamos como favicon y el `.exe` como icono del programa y de su ventana.

#### Scenario: Pestaña del navegador
- **WHEN** se abre la web
- **THEN** la pestaña muestra el icono de Rotamos y «Marcador»

#### Scenario: Ejecutable
- **WHEN** se mira `VolleyScore.exe` en el Explorador o se abre
- **THEN** el archivo, la ventana y la barra de tareas muestran el icono de Rotamos

### Requirement: Volver al inicio
El nombre «Marcador» de la cabecera, con su logotipo, MUST llevar a la portada. La cabecera MUST NOT tener un botón «Inicio» aparte.

#### Scenario: Desde un proyecto
- **WHEN** desde la cronología de un proyecto se pulsa «Marcador»
- **THEN** se muestra la portada

#### Scenario: Pantallas sin cabecera
- **WHEN** se está anotando o siguiendo un partido en directo, sin cabecera
- **THEN** la pantalla ofrece su propio enlace para volver a la portada

### Requirement: Portada de la web
La portada de la web MUST ofrecer tres botones: «Anotar un partido en directo», «Seguir un partido» y «Crear un marcador de un partido ya disputado».

#### Scenario: Anotar
- **WHEN** se pulsa «Anotar un partido en directo»
- **THEN** se muestra la pantalla para anotar un partido nuevo

#### Scenario: Partido disputado
- **WHEN** se pulsa «Crear un marcador de un partido ya disputado»
- **THEN** se muestra la pantalla de partidos disputados, a la que el navegador permite volver atrás

### Requirement: Seguir desde la portada
El botón «Seguir un partido» MUST desplegar en la propia portada el campo para el código del partido, y plegarlo al volver a pulsarlo.

#### Scenario: Seguir
- **WHEN** se pulsa «Seguir un partido», se escribe un código en minúsculas y se confirma
- **THEN** se sigue el partido de ese código

#### Scenario: Plegar
- **WHEN** se vuelve a pulsar «Seguir un partido»
- **THEN** el campo se oculta

### Requirement: Pantalla de partidos disputados
La pantalla de partidos disputados MUST ofrecer «Nuevo proyecto», «Importar proyecto» y «Abrir proyecto existente». Cada botón MUST desplegar su contenido sin cambiar de pantalla, con uno abierto como máximo, y plegarlo al volver a pulsarlo.

#### Scenario: Al entrar
- **WHEN** se entra en la pantalla
- **THEN** se ven los tres botones, sin ninguno desplegado

#### Scenario: Nuevo
- **WHEN** se pulsa «Nuevo proyecto»
- **THEN** se despliega el formulario con nombre del partido, fecha, competición y categoría

#### Scenario: Importar
- **WHEN** se pulsa «Importar proyecto»
- **THEN** se despliegan la importación desde un ZIP y la importación por código

#### Scenario: Cambiar de opción
- **WHEN** con «Nuevo proyecto» desplegado se pulsa «Abrir proyecto existente»
- **THEN** se pliega el formulario y se ven los proyectos guardados

#### Scenario: Importar varios sets
- **WHEN** una importación por código crea varios proyectos
- **THEN** se despliega «Abrir proyecto existente», con los nuevos en la lista y el aviso de cuántos se han creado

### Requirement: Portada del ejecutable
La portada del `.exe` MUST ser la pantalla de partidos disputados y MUST NOT ofrecer anotar ni seguir partidos en directo.

#### Scenario: Abrir el programa
- **WHEN** se abre el `.exe`
- **THEN** se ven «Nuevo proyecto», «Importar proyecto» y «Abrir proyecto existente»

### Requirement: Partidos a medias al anotar
La pantalla de anotar un partido nuevo MUST mostrar, antes del formulario, los partidos que se anotan en ese dispositivo, y permitir continuarlos y eliminarlos con confirmación.

#### Scenario: Continuar
- **WHEN** hay un partido a medias y se pulsa «Anotar un partido en directo»
- **THEN** aparece con su opción de continuar, y debajo el formulario de uno nuevo

#### Scenario: Ninguno
- **WHEN** no hay partidos en el dispositivo
- **THEN** solo se ve el formulario
