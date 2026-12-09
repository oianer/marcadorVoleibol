# team-management Specification

## Purpose

Configurar la identidad de los dos equipos (nombres, colores y escudos) que se muestra en la aplicación y en el marcador.

## Requirements

### Requirement: Datos del equipo
El sistema MUST permitir configurar en cada equipo el nombre, la abreviatura, un nombre corto opcional para el marcador y los colores principal, secundario y de texto.

#### Scenario: Con nombre corto
- **WHEN** el equipo tiene nombre corto y el diseño pide el nombre corto
- **THEN** el marcador muestra el nombre corto

#### Scenario: Sin nombre corto
- **WHEN** el equipo no tiene nombre corto y el diseño pide el nombre corto
- **THEN** el marcador muestra el nombre completo, en cualquier formato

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
