# Spec Delta

## ADDED Requirements

### Requirement: Versión visible
La aplicación MUST mostrar en un sitio siempre accesible, el pie de la pantalla de inicio, su versión y la fecha de esa versión, y MUST guardarlas en el registro al arrancar. La versión MUST ser la misma que comprueban el empaquetado y la etiqueta, y la que se escribe en los proyectos exportados. La fecha MUST ser la del commit con el que se compiló, fijada al empaquetar; sin empaquetar, «desarrollo».

#### Scenario: Ejecutable
- **WHEN** se abre el `.exe` generado con la versión `1.0.0` desde un commit del 9 dic 2026
- **THEN** el pie de la pantalla de inicio dice «VolleyScore 1.0.0 · 9 dic 2026» y el registro lo recoge

#### Scenario: Desarrollo
- **WHEN** se abre el programa desde el código fuente
- **THEN** el pie dice «VolleyScore 1.0.0 · desarrollo»

#### Scenario: Proyecto exportado
- **WHEN** se exporta un proyecto desde el `.exe` `1.0.0`
- **THEN** `metadata/version.json` indica la versión `1.0.0`
