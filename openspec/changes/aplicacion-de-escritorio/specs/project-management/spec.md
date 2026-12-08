# Spec Delta

## MODIFIED Requirements

### Requirement: Guardado automático local
El sistema MUST guardar automáticamente cada cambio en el equipo y MUST avisar si el guardado falla. Un fallo a mitad de un guardado MUST NOT estropear lo guardado antes.

#### Scenario: Cerrar y volver
- **WHEN** el usuario modifica un proyecto, cierra la aplicación y la vuelve a abrir
- **THEN** el proyecto conserva equipos, escudos, eventos y diseños

#### Scenario: Fallo de guardado
- **WHEN** no se puede guardar, por ejemplo por falta de espacio
- **THEN** se muestra un aviso visible que recomienda exportar el proyecto

#### Scenario: Proyecto dañado
- **WHEN** un proyecto guardado no se puede leer
- **THEN** se indica, no se borra y los demás se pueden usar

### Requirement: Navegación
El sistema MUST dar acceso directo a inicio, partido, equipos, sets, marcador, cronología, diseño con vista previa y vídeo, e indicar el proyecto y la sección actuales.

#### Scenario: Cambiar de sección
- **WHEN** el usuario pasa de la cronología al diseño de un proyecto
- **THEN** ve el diseño de ese proyecto y se indica la sección actual

### Requirement: Interfaz adaptable
La interfaz MUST ser cómoda a pantalla completa y utilizable en una ventana estrecha.

#### Scenario: Ventana estrecha
- **WHEN** la ventana mide 400 píxeles de ancho
- **THEN** los controles siguen siendo accesibles sin desplazamiento horizontal

### Requirement: Privacidad
La aplicación MUST NOT enviar vídeos ni datos de los proyectos fuera del equipo, ni permitir que otros programas o páginas web los lean a través de ella.

#### Scenario: Uso completo
- **WHEN** el usuario crea un proyecto, ve su vídeo y genera el resultado
- **THEN** no se envía nada por la red

#### Scenario: Página ajena
- **WHEN** una página abierta en un navegador del equipo intenta leer el vídeo a través de la aplicación
- **THEN** se rechaza
