# Spec Delta

## ADDED Requirements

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
