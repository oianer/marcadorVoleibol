# Tasks

Cada grupo es una incidencia de GitHub con el mismo título; la etiqueta indica el modelo que la implementa. No se pasa de fase con errores importantes en la anterior.

## 1. [SONNET] Fase 1: Base web e integración continua

Hito: MVP · Etiquetas: web, testing

- [x] 1.1 Crear `web/` con Vite, TypeScript estricto, Vitest y ESLint (con `domain/` aislado de la interfaz); verificar que `npm run build`, `test` y `lint` pasan
- [x] 1.2 Crear el flujo de GitHub Actions web (tipos, linter, pruebas, build) y `openspec validate --all --strict`; verificar que sale en verde en un PR
- [x] 1.3 Añadir `fonts/` con tipografías OFL y sus licencias; verificar que la web las carga

## 2. [OPUS] Fase 1: Modelo de datos y persistencia

Hito: MVP · Etiquetas: web, enhancement

- [x] 2.1 Definir los tipos de proyecto, equipos, sets, eventos y diseños (D6, D7); verificar con la comprobación de tipos y documentar en `docs/formato-proyecto.md`
- [x] 2.2 Implementar el almacén IndexedDB con guardado automático y aviso de fallo; verificar con pruebas sobre `fake-indexeddb`

## 3. [SONNET] Fase 1: Navegación y gestión de proyectos

Hito: MVP · Etiquetas: web

- [x] 3.1 Crear estilos base, enrutado por hash y navegación; verificar que recargar conserva la sección y que es usable a 400 px
- [x] 3.2 Crear inicio con crear, abrir, duplicar y eliminar con confirmación; verificar los escenarios de `project-management`

## 4. [OPUS] Fase 2: Motor de reglas de voleibol

Hito: MVP · Etiquetas: volleyball, testing

- [x] 4.1 Implementar formato, sets, estado inicial, sets anteriores y final de set; verificar con todas las pruebas del apartado 12.1 de los requisitos
- [x] 4.2 Implementar el saque; verificar con pruebas de saque propio, del receptor y cambio manual

## 5. [OPUS] Fase 2: Historial de eventos, deshacer y rehacer

Hito: MVP · Etiquetas: volleyball, testing

- [x] 5.1 Implementar la reconstrucción del estado desde los eventos, incluidos `set_end` y corrección absoluta; verificar con pruebas de recálculo
- [x] 5.2 Implementar edición, inserción, borrado, reordenación y desplazamiento como operaciones puras; verificar con pruebas de cada una
- [x] 5.3 Implementar deshacer/rehacer; verificar con los escenarios de `scoring-and-events`
- [x] 5.4 Implementar la detección de inconsistencias y el análisis de tiempos; verificar con pruebas de desorden, negativos, fuera de duración y todos los formatos

## 6. [SONNET] Fase 3: Configuración de partido y sets

Hito: MVP · Etiquetas: web, volleyball

- [x] 6.1 Crear la pantalla de partido (datos, formato, duración opcional del vídeo); verificar que persiste al recargar
- [x] 6.2 Crear la pantalla de sets (reglas, estado inicial, sets anteriores, set aislado); verificar en navegador los escenarios de `volleyball-rules`

## 7. [OPUS] Fase 3: Panel de control del marcador

Hito: MVP · Etiquetas: web, volleyball

- [x] 7.1 Crear el panel con botones grandes, saque, corrección, deshacer/rehacer y fin e inicio de set; verificar en navegador registrando un set completo
- [x] 7.2 Crear el campo de tiempo rápido y el registro por teclado; verificar registrando puntos sin ratón
- [x] 7.3 Crear la configuración de atajos con detección de conflictos; verificar que escribir en otros campos no altera el marcador
- [x] 7.4 Crear el cronómetro manual y su uso al registrar; verificar con pruebas de pausa, ajuste, segundo plano y tiempo escrito

## 8. [SONNET] Fase 3: Vista de cronología

Hito: MVP · Etiquetas: web

- [x] 8.1 Crear la tabla con marcador, saque e inconsistencias; verificar que coincide con el motor
- [x] 8.2 Añadir edición, inserción, borrado, reordenación, ordenar, desplazar y buscar; verificar los escenarios de `event-timeline` y que todo se puede deshacer

## 9. [SONNET] Fase 4: Equipos y escudos

Hito: MVP · Etiquetas: web

- [x] 9.1 Crear la pantalla de equipos; verificar que nombres y colores persisten
- [x] 9.2 Implementar la carga segura de escudos (D9); verificar con pruebas de archivo falso y SVG con script

## 10. [OPUS] Fase 4: Dibujo SVG del marcador

Hito: MVP · Etiquetas: overlay, web

- [x] 10.1 Implementar el SVG horizontal y el compacto como función pura; verificar con pruebas de elementos ocultos, sin escudo y nombre largo
- [x] 10.2 Implementar posición y escala (D8); verificar con casos en `fixtures/` reutilizables desde Python
- [x] 10.3 Comprobar que `resvg` produce la misma imagen que el navegador en ambos diseños y todas las fuentes; verificar por comparación de imágenes

## 11. [SONNET] Fase 4: Pantalla del diseñador

Hito: MVP · Etiquetas: web, overlay

- [x] 11.1 Crear los controles y la vista previa en tres resoluciones; verificar que todo cambio se refleja al instante
- [x] 11.2 Añadir varios diseños, inicio y fin del marcador y elección del momento; verificar los escenarios de `scoreboard-designer`

## 12. [OPUS] Fase 5: Exportación e importación

Hito: MVP · Etiquetas: export-import, testing

- [x] 12.1 Implementar la línea temporal calculada (D1); verificar con pruebas de simultáneos, inicio, fin y proyecto incompleto
- [x] 12.2 Implementar la exportación ZIP; verificar contenido y huellas
- [x] 12.3 Implementar importación con validación, migraciones y conflicto; verificar ida y vuelta, corruptos y versión futura
- [x] 12.4 Generar los paquetes de `fixtures/` y completar `docs/formato-proyecto.md`; verificar que las pruebas los regeneran idénticos

## 13. [SONNET] Fase 5: Pantalla de exportación y despliegue en Vercel

Hito: MVP · Etiquetas: web, export-import, documentation

- [x] 13.1 Crear la pantalla de exportar e importar con avisos; verificar en navegador
- [x] 13.2 Configurar Vercel como sitio estático y documentarlo; verificar que la URL pública funciona

## 14. [SONNET] Fase 6: Base del renderer

Hito: Renderer MVP · Etiquetas: renderer, testing

- [x] 14.1 Crear `renderer/` para Python 3.12 con dependencias fijadas, `pytest` y `ruff`; verificar que ambos pasan
- [x] 14.2 Añadir las pruebas Python con FFmpeg a GitHub Actions; verificar que sale en verde en un PR

## 15. [OPUS] Fase 6: Lectura del proyecto y análisis del vídeo

Hito: Renderer MVP · Etiquetas: renderer, export-import

- [x] 15.1 Implementar la lectura segura del ZIP; verificar con `fixtures/` y paquetes corruptos y maliciosos
- [x] 15.2 Implementar la localización de FFmpeg y el análisis con ffprobe; verificar con vídeos sintéticos girados, VFR, sin audio e ilegibles
- [x] 15.3 Implementar errores críticos y advertencias; verificar cada escenario de `renderer-project-reader`

## 16. [OPUS] Fase 6: Generación del overlay y sincronización

Hito: Renderer MVP · Etiquetas: renderer, overlay, testing

- [x] 16.1 Implementar la rasterización y la posición; verificar con los casos compartidos, incluido vertical
- [x] 16.2 Implementar la lista temporal y el filtro (D3); verificar fotograma a fotograma a 25, 29,97, 30, 50, 60 fps y VFR
- [x] 16.3 Implementar el MOV ProRes 4444; verificar el alfa dentro y fuera del marcador y su composición sobre otro fondo

## 17. [OPUS] Fase 6: Composición del vídeo final

Hito: Renderer MVP · Etiquetas: renderer, testing

- [x] 17.1 Implementar el MP4 con perfiles y audio copiado o recodificado; verificar resolución, fotogramas, duración, audio y sincronización
- [x] 17.2 Implementar progreso, cancelación, espacio en disco y archivos parciales; verificar que al cancelar no queda nada y el original no cambia
- [x] 17.3 Implementar la comprobación del resultado; verificar que un archivo truncado no se da por bueno

## 18. [SONNET] Fase 6: Ventana de Windows

Hito: Renderer MVP · Etiquetas: renderer

- [x] 18.1 Crear la ventana con selección, salida y calidad; verificar manualmente
- [x] 18.2 Conectar advertencias, progreso, cancelación, registro y abrir carpeta; verificar un proceso completo y uno cancelado

## 19. [OPUS] Fase 7: Pruebas integrales

Hito: v1.0 · Etiquetas: testing

- [x] 19.1 Automatizar proyecto de ejemplo, ZIP, overlay y MP4 con vídeo sintético; verificar tiempos, alfa, audio y resolución
- [x] 19.2 Recorrer en navegador y Windows los criterios de aceptación 1 a 20; verificar con el resultado anotado en la incidencia

## 20. [SONNET] Fase 8: Ejecutable de Windows

Hito: v1.0 · Etiquetas: renderer

- [x] 20.1 Crear el script de PyInstaller con FFmpeg, fuentes y licencias; verificar sin Python ni FFmpeg en el PATH
- [x] 20.2 Preparar la publicación como GitHub Release; verificar descargando y ejecutando el archivo

## 21. [SONNET] Fase 8: Documentación de uso

Hito: v1.0 · Etiquetas: documentation

- [x] 21.1 Escribir la guía de uso de ambas aplicaciones y la de problemas frecuentes (SmartScreen, espacio, tiempos); verificar siguiéndola paso a paso (cubierta por la guía verificada en la tarea 4.3 de `aplicacion-de-escritorio`)
- [x] 21.2 Documentar el desarrollo, FFmpeg y la generación del ejecutable; verificar los comandos en una copia limpia

## Workflow follow-up

- Archivar el cambio cuando se cumplan los criterios de aceptación.
