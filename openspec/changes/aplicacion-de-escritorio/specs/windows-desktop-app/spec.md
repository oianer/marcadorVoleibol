# Spec Delta

## ADDED Requirements

### Requirement: Aplicación completa
La aplicación de Windows MUST permitir, en una sola ventana, sin navegador y sin conexión, crear el proyecto, anotar el partido, diseñar el marcador y generar el vídeo.

#### Scenario: De principio a fin
- **WHEN** el usuario crea un proyecto, elige su vídeo, anota un set y pulsa generar
- **THEN** obtiene el MP4 con el marcador sin usar la web ni exportar ningún archivo

#### Scenario: Abrir dos veces
- **WHEN** la aplicación está abierta y se vuelve a abrir
- **THEN** se muestra la ventana que ya estaba

### Requirement: Vídeo del proyecto
La aplicación MUST permitir elegir un vídeo para cada proyecto y recordarlo en ese equipo, sin copiarlo ni incluirlo en la copia de seguridad.

#### Scenario: Volver otro día
- **WHEN** el usuario cierra la aplicación y reabre el proyecto
- **THEN** su vídeo sigue elegido

#### Scenario: Archivo movido
- **WHEN** el vídeo ya no está donde estaba
- **THEN** se indica y se ofrece elegirlo de nuevo, sin perder nada del proyecto

#### Scenario: Duplicar
- **WHEN** se duplica un proyecto
- **THEN** la copia no tiene vídeo elegido

### Requirement: Generar desde el proyecto
La aplicación MUST generar el vídeo a partir del proyecto abierto, tal como está al pulsar generar, permitiendo elegir la calidad y la carpeta de destino, que por defecto es la del vídeo.

#### Scenario: Seguir trabajando
- **WHEN** el usuario cambia de sección o edita el proyecto mientras se genera
- **THEN** el proceso continúa, sin incluir esos cambios

#### Scenario: Uno cada vez
- **WHEN** se está generando un vídeo
- **THEN** no se puede iniciar otro

#### Scenario: Falta algo
- **WHEN** hay eventos sin tiempo o no hay vídeo elegido
- **THEN** no se puede generar y se indica qué falta

## MODIFIED Requirements

### Requirement: Distribución
El programa MUST funcionar en Windows 10 y 11 de 64 bits sin instalar Python ni FFmpeg, y con rutas con espacios, tildes y eñes. Si al sistema le falta el componente WebView2 de Microsoft, MUST explicar cómo instalarlo.

#### Scenario: Equipo limpio
- **WHEN** se abre el ejecutable en un equipo con Windows 11 sin Python ni FFmpeg
- **THEN** se puede generar un vídeo

#### Scenario: Ruta con caracteres especiales
- **WHEN** el vídeo está en `C:\Vídeos\Temporada 26\Peñón.mp4`
- **THEN** se reproduce y se procesa con normalidad

#### Scenario: Sin WebView2
- **WHEN** se abre en un equipo sin WebView2
- **THEN** se explica qué falta y de dónde descargarlo

#### Scenario: Versión nueva
- **WHEN** el usuario sustituye la carpeta del programa por la de una versión posterior
- **THEN** conserva sus proyectos

## REMOVED Requirements

### Requirement: Selección
**Reason**: ya no se elige un ZIP; lo sustituyen «Vídeo del proyecto» y «Generar desde el proyecto».
**Migration**: abrir el proyecto en la aplicación o importar su ZIP.

### Requirement: Tipo de salida
**Reason**: solo se genera el MP4; la calidad está en «Generar desde el proyecto».
**Migration**: ninguna; el MOV no se usaba.
