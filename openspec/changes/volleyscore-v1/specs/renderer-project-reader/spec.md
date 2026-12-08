# Spec Delta

## Purpose

Leer de forma segura el paquete exportado por la web y comprobar, antes de procesar, que el proyecto y el vídeo son compatibles.

## ADDED Requirements

### Requirement: Validar el paquete
El programa MUST comprobar que el ZIP es válido, contiene los archivos necesarios, tiene una versión admitida, es apto para vídeo y sus datos calculados corresponden al proyecto.

#### Scenario: No válido
- **WHEN** se elige un ZIP corrupto o sin archivos necesarios
- **THEN** se explica el problema y no se puede iniciar

#### Scenario: Versión no admitida
- **WHEN** el paquete tiene una versión desconocida
- **THEN** se indica si hay que actualizar el programa o volver a exportar

#### Scenario: Incompleto
- **WHEN** el paquete está marcado como no apto para vídeo
- **THEN** se explica qué hay que completar en la web

### Requirement: Lectura segura
El programa MUST NOT escribir fuera de su carpeta temporal ni cargar recursos externos al paquete por el contenido de este.

#### Scenario: Ruta maliciosa
- **WHEN** el ZIP contiene una entrada con ruta `../../archivo`
- **THEN** no se escribe ningún archivo fuera de la carpeta temporal

#### Scenario: Referencia externa
- **WHEN** una imagen del marcador hace referencia a un archivo del equipo o a Internet
- **THEN** el paquete se rechaza

### Requirement: Analizar el vídeo
El programa MUST obtener del vídeo duración, resolución, orientación, frecuencia y audio, y rechazarlo si no es legible o no contiene vídeo.

#### Scenario: Grabado en vertical
- **WHEN** el vídeo lleva indicación de giro
- **THEN** se usan las dimensiones tal como se ve al reproducirlo

### Requirement: Errores críticos y advertencias
El programa MUST mostrar los problemas antes de comenzar; los errores críticos impiden iniciar y las advertencias requieren aceptación.

#### Scenario: Evento posterior al final
- **WHEN** un cambio de marcador cae después de la duración del vídeo
- **THEN** se advierte con su tiempo y se puede continuar

#### Scenario: Todos posteriores
- **WHEN** todos los cambios caen después del final
- **THEN** es un error crítico

#### Scenario: Características delicadas
- **WHEN** el vídeo tiene frecuencia variable, HDR o píxeles no cuadrados
- **THEN** se advierte de su posible efecto

#### Scenario: Vídeo entrelazado
- **WHEN** el vídeo indica que es entrelazado
- **THEN** se advierte de que pueden verse líneas en los movimientos rápidos y se puede continuar

#### Scenario: Sin indicación de entrelazado
- **WHEN** el vídeo es progresivo o no indica el orden de campos
- **THEN** no se advierte de entrelazado

#### Scenario: Sin FFmpeg
- **WHEN** no se encuentra FFmpeg
- **THEN** es un error crítico con instrucciones
