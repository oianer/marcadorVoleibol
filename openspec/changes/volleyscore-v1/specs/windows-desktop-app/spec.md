# Spec Delta

## Purpose

Ofrecer en Windows una ventana sencilla para generar el vídeo sin consola, sin Python y sin conocer FFmpeg.

## ADDED Requirements

### Requirement: Selección
La ventana MUST permitir elegir el ZIP, el vídeo y la carpeta de destino, y mostrar claramente el nombre del proyecto y del vídeo.

#### Scenario: Todo elegido
- **WHEN** ZIP, vídeo y carpeta son válidos
- **THEN** se muestran los nombres y se puede iniciar

### Requirement: Tipo de salida
La ventana MUST permitir elegir solo overlay, solo vídeo final o ambos, y la calidad del vídeo.

#### Scenario: Ambos
- **WHEN** se elige generar ambos
- **THEN** se obtienen el MOV y el MP4

### Requirement: Progreso
La ventana MUST mostrar la fase, el porcentaje y el tiempo restante estimado, sin dejar de responder.

#### Scenario: Proceso largo
- **WHEN** el proceso dura varios minutos
- **THEN** la ventana responde y el progreso avanza

### Requirement: Cancelar
El programa MUST permitir cancelar, también al cerrar la ventana, deteniendo FFmpeg y borrando solo sus propios temporales.

#### Scenario: Cancelar
- **WHEN** el usuario cancela
- **THEN** no quedan procesos ni temporales, y los demás archivos siguen intactos

### Requirement: Errores y registro
El programa MUST mostrar los errores en lenguaje comprensible y guardar un registro técnico accesible desde la ventana.

#### Scenario: Falla FFmpeg
- **WHEN** FFmpeg termina con error
- **THEN** se explica lo ocurrido y se ofrece abrir el registro

### Requirement: Finalización
Al terminar, la ventana MUST indicar los archivos generados y permitir abrir su carpeta.

#### Scenario: Abrir
- **WHEN** termina correctamente
- **THEN** se puede abrir la carpeta de resultados

### Requirement: Distribución
El programa MUST funcionar en Windows 10 y 11 de 64 bits sin instalar Python ni FFmpeg, y con rutas con espacios, tildes y eñes.

#### Scenario: Equipo limpio
- **WHEN** se abre el ejecutable en un equipo sin Python ni FFmpeg
- **THEN** se puede generar un vídeo

#### Scenario: Ruta con caracteres especiales
- **WHEN** el vídeo está en `C:\Vídeos\Temporada 26\Peñón.mp4`
- **THEN** se procesa con normalidad
