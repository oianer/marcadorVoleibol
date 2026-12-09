# Tasks

## 1. [OPUS] Registro en directo en el móvil

- [x] 1.1 Crear el registro de L2 (equipos, al mejor de 3 o 5, saque inicial, eventos con hora real, revisión) y calcular su marcador con las reglas del dominio; probar saque deducido, corrección de saque, tiempos muertos por encima del límite, deshacer repetido, final de set con y sin confirmación y fin del partido
- [x] 1.2 Guardar el registro en IndexedDB al registrar cada evento; probar con `fake-indexeddb` que tras recargar se conservan los eventos y la revisión
- [x] 1.3 Calcular el resumen público de L5 a partir del registro; probar que no contiene más datos que los de `live-sharing` («Datos publicados»)

## 2. [SONNET] Pantalla de anotar

- [x] 2.1 Añadir el formulario de inicio con los datos mínimos y la ruta `#/anotar/<id>` (L1); verificar en el navegador el rechazo sin nombre y el arranque en 0-0 con el saque elegido
- [x] 2.2 Dibujar la pantalla de anotar (zonas por equipo, sets, tiempos muertos, saque, deshacer, cerrar set) en horizontal y en vertical; verificar en un móvil real o en el emulador del navegador que todo cabe sin desplazar y que cada toque suma al instante
- [x] 2.3 Ofrecer en el inicio del navegador «Anotar un partido en directo» y «Seguir un partido», sin mostrar anotar en el ejecutable; verificar en los dos entornos

## 3. [OPUS] Servidor y base de datos

- [x] 3.1 Instalar Upstash Redis desde el Marketplace en el proyecto de Vercel existente, en el plan gratuito, sin pago por uso y en Frankfurt (L6); es un paso de la usuaria en el panel, ya hecho; verificar que las variables de entorno aparecen con `vercel env ls` o en el panel
- [x] 3.2 Rotar en Upstash las credenciales que usa el servidor y guardarlas en Vercel como Secret en *Production* y *Preview* (sin *Development*: Vercel no admite Secret ahí y en local se prueba con la base de datos simulada); desconectar la base de datos del proyecto para quitar las variables de la integración, que no se pueden editar; verificar que desaparece el aviso «Needs Attention» y que una versión de prueba sigue conectando con la base de datos
- [x] 3.3 Fijar la región de las funciones del proyecto de Vercel en Frankfurt (`fra1`), junto a la base de datos (L6); verificar en la respuesta de una función de prueba (cabecera `x-vercel-id`) que se ejecuta en `fra1`
- [x] 3.4 Crear las funciones de `api/` (crear, tomar el control, enviar, resumen público, registro completo) con secreto resumido con SHA-256, código de lectura de L4, control por dispositivo y caducidad de 30 días renovada en cada envío; probar con una base de datos simulada los rechazos por secreto, dispositivo y revisión, y que un secreto falso no revela si el partido existe
- [x] 3.5 Añadir las cabeceras de caché de L5 al resumen y CORS para que el ejecutable lea el registro completo; verificar las cabeceras con una petición real a una versión de prueba
- [x] 3.6 Aplicar los límites de L9 con `@upstash/ratelimit`; probar que probar cientos de códigos se rechaza y que cincuenta lectores de un partido no superan el límite
- [x] 3.7 Documentar las funciones y la instalación en `docs/despliegue.md`; verificar los pasos contra la versión de prueba

## 4. [OPUS] Envío y relevo

- [x] 4.1 Enviar el documento entero cuando hay red y hay cambios, con reintentos al volver la conexión (L3); probar sin conexión, con cortes a mitad de envío y con envíos repetidos que no se duplica nada ni cambia la hora real
- [x] 4.2 Mostrar los eventos sin enviar y obtener enlace y código al crear el partido, también si se creó sin conexión; verificar en el navegador cortando la red
- [x] 4.3 Tomar el control al abrir el enlace de edición en otro dispositivo, mostrando la última modificación en la nube; pasar a solo lectura y avisar de lo descartado al recibir 409; verificar con dos navegadores

## 5. [SONNET] Seguir en directo

- [ ] 5.1 Añadir `#/ver/<código>` y la redirección `/v/<código>` con consulta cada 4 s y al volver a la pestaña; verificar con dos navegadores que un punto aparece en menos de 10 s
- [ ] 5.2 Mostrar «actualizado hace…», la falta de conexión de quien mira, el partido terminado con los resultados por set y el partido caducado o inexistente; verificar cada caso en el navegador

## 6. [OPUS] Importar por código

- [ ] 6.1 Convertir el registro en proyectos: entero, o uno por set elegido con su estado inicial (L7), sin tiempos de vídeo y con el código de origen; probar el set 2 tras un 25-21, el partido entero, los nombres y un partido aún en curso
- [ ] 6.2 Añadir «Importar por código» en la aplicación, con la elección de sets y la pregunta de reemplazar o copiar; verificar en el ejecutable sin conexión, con un código inexistente y con un partido real
- [ ] 6.3 Actualizar la guía de uso y problemas frecuentes y verificar los pasos en la aplicación

## 7. [SONNET] Sincronizar con el vídeo

- [ ] 7.1 Calcular los tiempos de vídeo a partir de un evento ancla, para todos o desde ese evento (L8); probar el ejemplo de la especificación, los eventos que ya tenían tiempo y los que quedan en negativo
- [ ] 7.2 Añadir «Situar en el vídeo» a la cronología, con el tiempo del vídeo abierto o uno escrito y la confirmación cuando se sobrescriben tiempos; verificar en el ejecutable con un proyecto importado
- [ ] 7.3 Documentar la sincronización en la guía de uso y verificar los pasos en la aplicación

## 8. [OPUS] Publicación y verificación integral

- [ ] 8.1 Revisar en un móvil el aspecto de toda la web publicada en su versión actual y corregir lo que quede mal; verificar en Android e iOS
- [ ] 8.2 Reactivar el despliegue desde `main` o documentar la publicación manual, publicar la web con las funciones y apuntar el ejecutable a esa dirección; verificar que el ejecutable importa de la web publicada
- [ ] 8.3 Recorrido completo: anotar un partido real (o simulado) desde un móvil con cortes de cobertura y un relevo, seguirlo desde otro, importarlo por sets, sincronizarlo y generar el vídeo; verificar que el marcador coincide con la grabación

## Workflow follow-up

- Publicar la v1.1.0 tras la verificación integral.
- Archivar el cambio cuando estén fusionadas todas las incidencias.
