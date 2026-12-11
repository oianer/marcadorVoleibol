# Spec Delta

## ADDED Requirements

### Requirement: Guardar y compartir partidos anteriores
Cada partido de «Partidos anteriores» MUST tener un botón con el icono habitual de descargar, que lo guarda en un archivo del dispositivo, y otro con el icono habitual de compartir, que abre el menú de compartir del sistema con ese archivo, sin texto visible. El archivo MUST ser un proyecto en ZIP que la aplicación de Windows pueda importar.

#### Scenario: Botones
- **WHEN** se despliega «Partidos anteriores»
- **THEN** cada partido muestra los iconos de descargar y compartir, sin texto visible, y un lector de pantalla los anuncia como «Descargar» y «Compartir»

#### Scenario: Descargar
- **WHEN** se toca el icono de descargar de un partido
- **THEN** se guarda en el dispositivo un ZIP con la fecha y el nombre del partido, sin más avisos

#### Scenario: Compartir
- **WHEN** se toca el icono de compartir de un partido en un móvil
- **THEN** se abre el menú de compartir del sistema con el ZIP del partido

#### Scenario: Navegador que no comparte archivos
- **WHEN** el navegador no permite compartir archivos, o se usa un ordenador
- **THEN** solo aparece el icono de descargar

#### Scenario: El navegador rechaza el archivo
- **WHEN** se toca el icono de compartir y el navegador no admite compartir el ZIP
- **THEN** el archivo se descarga

#### Scenario: Importar en la aplicación de Windows
- **WHEN** se importa en la aplicación de Windows el ZIP descargado de un partido terminado
- **THEN** el proyecto tiene sus equipos, colores, reglas y todos sus eventos, sin tiempos de vídeo, igual que al importarlo por código

#### Scenario: Partido a medias
- **WHEN** se descarga un partido que aún se está anotando
- **THEN** el ZIP lleva lo anotado hasta ese momento

#### Scenario: Sin conexión
- **WHEN** se descarga o se comparte un partido sin conexión
- **THEN** funciona igual, con lo guardado en el dispositivo
