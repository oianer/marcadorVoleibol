# Tasks

## 1. [OPUS] La interfaz en la aplicación de Windows

- [x] 1.1 Desactivar los despliegues automáticos de la web y guardar en `fixtures/` un ZIP de la versión publicada (G8); verificar que fusionar no despliega, que la web sigue en línea y que una prueba importa ese ZIP
- [x] 1.2 Abrir la interfaz en una ventana con el servidor local (G1, G2); probar el código de acceso, `Host`, rutas fuera de la carpeta y fragmentos de un archivo. Hasta el grupo 2, la ventana de Tkinter sigue accesible para generar
- [x] 1.3 Guardar proyectos y preferencias en disco mediante el puente (G3, G4); probar ida y vuelta con escudos, corte a mitad de escritura, archivo dañado, disco lleno e identificador malicioso
- [x] 1.4 Importar y exportar ZIP, una sola ventana y cierre con cambios sin guardar; verificar en la aplicación
- [x] 1.5 Incluir la interfaz en el ejecutable, con el nombre y las licencias nuevos, y compilarla en CI; verificar el autodiagnóstico del empaquetado y el aviso sin WebView2

## 2. [OPUS] Generar el vídeo desde la aplicación

- [x] 2.1 Elegir el vídeo del proyecto y recordarlo (G4); probar al reabrir, duplicar y con el archivo movido
- [x] 2.2 Generar desde el proyecto abierto (G5); probar con el puente real que el MP4 es el mismo que con el ZIP exportado, y que editar durante el proceso no lo altera
- [x] 2.3 Crear la sección «Vídeo» (G6) con avisos, progreso, cancelación y resultado; verificar cambio de sección, cierre durante el proceso, reemplazo y errores
- [x] 2.4 Eliminar la ventana de Tkinter y el MOV, y adaptar el autodiagnóstico; verificar `pytest`, `npm test` y el ejecutable
- [x] 2.5 Reescribir la guía de uso, problemas frecuentes, desarrollo y los README para la aplicación única; verificar los pasos

## 3. [SONNET] Reproductor de vídeo

- [x] 3.1 Reproducir el vídeo del proyecto, con controles y teclas, en **Marcador** y **Cronología** (G7); verificar que conserva la posición y explica un formato no reproducible
- [x] 3.2 Tomar del vídeo el tiempo de los eventos; probar la preferencia entre tiempo escrito, vídeo y cronómetro
- [x] 3.3 Mostrar el marcador sobre el vídeo; probar el estado en un instante, con eventos sin tiempo, y comparar con un MP4 generado en los mismos instantes
- [x] 3.4 Completar tiempos pendientes e ir al momento de un evento; verificar con un proyecto sin tiempos, incluidos un final de set y deshacer
- [x] 3.5 Usar un fotograma del vídeo como fondo en **Diseño**; verificar con un vídeo horizontal y otro vertical
- [x] 3.6 Actualizar la guía de uso y problemas frecuentes y verificar los pasos en la aplicación

## 4. [OPUS] Verificación integral

Incluye lo hecho en `marcador-tiempos-muertos-y-posicion`.

- [x] 4.1 Ampliar las pruebas integrales con tiempos muertos, apilado y posición arrastrada, del proyecto al MP4; verificar tiempos y posición
- [x] 4.2 Recorrido completo con el ejecutable y una grabación real: importar un ZIP de la web publicada, anotar con el reproductor, mover el marcador, generar, cerrar y reabrir
- [ ] 4.3 La persona usuaria sigue a mano la guía de uso

## Workflow follow-up

- Publicar la v1.0.0 con las incidencias de los dos cambios fusionadas. Descargar el ZIP desde la página de versiones y aceptar el aviso de SmartScreen: completa la tarea 21.1 de `volleyscore-v1`.
- Archivar en el orden del plan de migración.
