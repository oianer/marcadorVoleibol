# Spec Delta

## Purpose

Crear, conservar y organizar proyectos de partido en el propio navegador, sin cuentas ni servidores, y moverse con claridad entre las secciones de la aplicación.

## ADDED Requirements

### Requirement: Crear proyecto
El sistema MUST permitir crear un proyecto con nombre de partido obligatorio y fecha, competición y categoría opcionales.

#### Scenario: Solo con nombre
- **WHEN** el usuario crea un proyecto indicando solo el nombre
- **THEN** el proyecto se crea y aparece en la lista

#### Scenario: Sin nombre
- **WHEN** el usuario intenta crear un proyecto sin nombre
- **THEN** no se crea y se indica que el nombre es obligatorio

### Requirement: Guardado automático local
El sistema MUST guardar automáticamente cada cambio en el almacenamiento del navegador y MUST avisar si el guardado falla.

#### Scenario: Cerrar y volver
- **WHEN** el usuario modifica un proyecto, cierra el navegador y lo vuelve a abrir en el mismo dispositivo
- **THEN** el proyecto conserva equipos, escudos, eventos y diseños

#### Scenario: Fallo de guardado
- **WHEN** el navegador rechaza el guardado
- **THEN** se muestra un aviso visible que recomienda exportar el proyecto

### Requirement: Lista de proyectos
La pantalla de inicio MUST mostrar los proyectos guardados, del más reciente al más antiguo, y permitir abrirlos, duplicarlos, exportarlos y eliminarlos.

#### Scenario: Sin proyectos
- **WHEN** no hay ningún proyecto
- **THEN** se ofrece crear uno o importarlo

### Requirement: Duplicar proyecto
El sistema MUST permitir duplicar un proyecto como copia independiente.

#### Scenario: Copia independiente
- **WHEN** el usuario duplica un proyecto y modifica la copia
- **THEN** el original no cambia

### Requirement: Eliminar proyecto con confirmación
El sistema MUST pedir confirmación, mostrando el nombre, antes de eliminar un proyecto.

#### Scenario: Cancelar
- **WHEN** el usuario cancela la confirmación
- **THEN** el proyecto se conserva

### Requirement: Navegación
El sistema MUST dar acceso directo a inicio, partido, equipos, sets, marcador, cronología, diseño con vista previa y exportación, e indicar el proyecto y la sección actuales.

#### Scenario: Recargar la página
- **WHEN** el usuario recarga estando en la cronología de un proyecto
- **THEN** vuelve a la cronología de ese proyecto

### Requirement: Interfaz adaptable
La interfaz MUST ser cómoda en ordenador y utilizable en pantallas estrechas.

#### Scenario: Pantalla estrecha
- **WHEN** se abre con 400 píxeles de ancho
- **THEN** los controles siguen siendo accesibles sin desplazamiento horizontal de la página

### Requirement: Privacidad
La aplicación web MUST NOT cargar vídeos ni enviar datos de los proyectos a ningún servidor.

#### Scenario: Uso completo
- **WHEN** el usuario crea, edita y exporta un proyecto
- **THEN** no se envía ninguna petición con datos del proyecto
