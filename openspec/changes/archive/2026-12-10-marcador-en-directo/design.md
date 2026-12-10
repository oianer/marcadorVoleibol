# Design

## Context

Ver proposal.md. La interfaz de `web/` es una aplicación Vite sin servidor. En el navegador guarda los proyectos en IndexedDB; dentro del ejecutable, en el disco. Las partes que solo existen en Windows (vídeo, generar, carpetas) ya tienen su alternativa en el navegador. La web publicada en Vercel está congelada: `vercel.json` tiene desactivado el despliegue desde Git, y `portada-y-alineacion` la dejó fuera de alcance.

Cada evento ya guarda `videoTimeMs`, que puede ser `null`, y `recordedAt`, la hora real. El estado inicial de un proyecto (`InitialState`) admite empezar en cualquier set, con los anteriores. Las reglas de voleibol, incluido el saque, se calculan en `web/src/domain/`.

## Goals / Non-Goals

**Goals:**
- Que quien anota nunca espere a la red.
- Reutilizar los tipos de evento y las reglas del dominio: el móvil produce la misma cronología que el escritorio.
- Que el servidor sea pequeño, sin estado propio salvo la base de datos, y gratuito con el uso previsto.

**Non-Goals:**
- Resolver conflictos entre varios dispositivos que anotan a la vez: solo anota el que tiene el control.
- Conexiones permanentes en tiempo real: la consulta periódica basta.
- Instalar la web como aplicación (PWA) con funcionamiento sin conexión al abrirla por primera vez: se carga con cobertura y luego aguanta los cortes.

## Decisions

### L1. Mismo código, rutas nuevas

Se añaden rutas a la aplicación actual: `#/anotar/<id>` para anotar y `#/ver/<código>` para seguir. Una dirección corta, `/v/<código>`, redirige a la segunda para poder compartirla con facilidad. En el navegador, el inicio ofrece primero «Anotar un partido en directo» y «Seguir un partido». El ejecutable no muestra la pantalla de anotar; sí «Importar por código».

Alternativa descartada: una segunda aplicación web separada. Duplicaría la compilación y las reglas.

### L2. El partido en directo es un registro de eventos, no un proyecto

En el móvil se guarda un registro pequeño en IndexedDB: id, equipos (nombre y color), al mejor de 3 o 5, saque inicial, eventos con `recordedAt` y `videoTimeMs: null`, revisión y estado de envío. Los tipos de evento son los del proyecto (`set_start`, `point`, `timeout`, `serve_change`, `set_end`). El marcador se calcula con las mismas funciones del dominio. El proyecto solo se crea al importar en el escritorio (L7).

### L3. Se envía el documento entero

Cada envío lleva el registro completo y el número de revisión del que parte. Un partido no pasa de unos pocos cientos de eventos (unas decenas de KB), así que:
- deshacer y corregir el saque no necesitan operaciones especiales;
- reenviar el mismo documento no duplica nada;
- con cobertura intermitente basta con enviar la última versión cuando vuelva la red, no cada evento.

El servidor acepta el envío si viene del dispositivo que tiene el control y la revisión es mayor que la guardada.

Alternativa descartada: enviar evento a evento con número de orden. Exige tratar aparte deshacer y los huecos, para el mismo resultado.

### L4. Credenciales sin cuentas

- **Edición:** un secreto aleatorio de 128 bits. Va en el fragmento del enlace (`#/anotar/<id>?k=…`), que el navegador no envía al servidor al cargar la página, y la interfaz lo manda en una cabecera. El servidor guarda solo su resumen (SHA-256).
- **Lectura:** un código de 6 caracteres de un alfabeto sin confusiones (sin 0/O ni 1/I/L), unos 700 millones de combinaciones, junto con un límite de consultas por origen (L9). Los datos no son sensibles (ver `live-sharing`).
- **Control:** cada dispositivo genera su propio id. Tomar el control con el enlace de edición lo registra como el dispositivo que anota. Un envío desde otro dispositivo se rechaza con 409, y la interfaz pasa a solo lectura y descarta lo pendiente, como pide la especificación.

### L5. Seguir en directo consultando cada pocos segundos

La página de seguimiento pide el resumen público cada 4 s, y lo vuelve a pedir enseguida al volver a la pestaña. El resumen lo calcula quien anota y lo envía junto con el registro: equipos, marcador, sets, tiempos muertos, saque y hora de la última modificación. Las respuestas se guardan en la caché de la CDN de Vercel unos 2 s, con la cabecera `s-maxage=2, stale-while-revalidate`. Así, con cincuenta familias mirando, a la base de datos le llega como mucho una lectura cada 2 s.

Alternativa descartada: WebSockets o tiempo real de la base de datos. Más piezas y conexiones abiertas para ganar 2 o 3 segundos que en voleibol no importan.

### L6. Servidor y base de datos

Funciones de Vercel en `api/`, en el mismo proyecto que publica la web: crear partido, tomar el control, enviar, leer el resumen público y leer el registro completo (para importar). El ejecutable llama a la dirección publicada. La base de datos se elige entre:

| | Upstash Redis | Supabase | Neon Postgres |
|---|---|---|---|
| Forma de los datos | una clave por partido, con el registro en JSON | tabla con una columna JSON | tabla con una columna JSON |
| Borrado a 30 días | nativo: caducidad de la clave, renovada en cada envío | tarea programada (`pg_cron`) | tarea programada (Vercel Schedules) |
| Plan gratuito con uso ocasional | sí | **los proyectos se pausan tras una semana sin actividad**: un partido cada dos semanas lo encontraría parado | se suspende y despierta solo, con algo de latencia la primera vez |
| Tiempo real nativo | no (no hace falta, L5) | sí | no |
| Sin cuentas | lo resuelven las funciones (L4) | si el navegador accede directamente, hay que diseñar RLS y funciones para el secreto; si no, igual que las demás | lo resuelven las funciones (L4) |
| Límite de consultas (L9) | biblioteca `@upstash/ratelimit` en la misma base de datos | hay que hacerlo aparte | hay que hacerlo aparte |

**Decisión: Upstash Redis**, desde el Marketplace de Vercel, con el plan gratuito. Encaja con los datos, que son un documento por partido, y con el borrado, que viene de serie. Además da el límite de consultas sin más piezas.

Supabase brillaría si la interfaz hablara directamente con la base de datos y usara su tiempo real. Aquí no aporta nada que haga falta, y la pausa por inactividad es un riesgo real con partidos espaciados.

**Condición: no pagar.** El plan gratuito de Upstash da, en diciembre de 2026, 500.000 comandos y 256 MB al mes. Estimación por partido de 2 h, con familias mirando todo el tiempo:
- quien anota: unos 300 envíos de 3 o 4 comandos, unos 1.200;
- quien sigue: como mucho una lectura cada 2 s por región de la CDN (L5), unas 3.600 o 7.200, más el límite de consultas;
- en total, del orden de 15.000 a 25.000 comandos.

Alcanza para unos 20 partidos al mes. Los datos ocupan unas decenas de KB por partido.

- **No se activa el pago por uso.** Si se agota el mes, fallan el directo y la importación por código hasta el mes siguiente. Anotar en el móvil y exportar a ZIP siguen funcionando.
- **Si se queda corto:** subir la caché de L5 a 4 o 5 s divide las lecturas.

Las funciones usan el plan Hobby de Vercel, también gratuito, que admite proyectos personales sin ánimo de lucro.

La base de datos se crea en Frankfurt (`eu-central-1`) y las funciones se fijan en la misma región (`fra1`), no en la predeterminada de Washington, para no cruzar el Atlántico en cada consulta.

### L7. Importar: partido entero o por sets

El escritorio descarga el registro con el código y crea uno o varios proyectos con el mismo código que hoy crea proyectos:
- **Partido entero:** un proyecto con todos los eventos y el estado inicial del set 1.
- **Por sets:** un proyecto por set elegido. Su estado inicial es el número de set, los sets anteriores con su resultado (calculado del registro), 0-0 y el saque de su `set_start`, sin tiempos muertos pedidos. Solo lleva los eventos de su set.

Los eventos llegan con `videoTimeMs: null`, así que la cronología los señala como sin tiempo hasta sincronizar (L8). Los equipos llegan sin escudos ni jugadoras, y el diseño del marcador es el predeterminado. El proyecto guarda el código de origen para preguntar si reemplazar o hacer copia al importar de nuevo.

### L8. Sincronizar

Es una acción en la cronología: «Situar en el vídeo» sobre un evento. Toma el tiempo del vídeo abierto (o uno escrito) y calcula `videoTimeMs = ancla + (recordedAt − recordedAt del evento ancla)` para todos los eventos, o desde ese evento en adelante. Los milisegundos de `recordedAt` se conservan desde el móvil, porque `Date.now()` basta para esa precisión.

### L9. Límite de consultas

Por IP, con una ventana deslizante:
- crear partido: unos pocos por hora;
- leer por código: generoso, unas 60 por minuto, para no molestar a quien sigue el partido;
- códigos inexistentes: estricto, para frenar a quien los vaya probando.

Lo que ya resuelve la caché de L5 no consume límite.

## Risks / Trade-offs

- **[La hora del móvil que anota está desajustada]** → No importa: la sincronización usa diferencias entre eventos del mismo móvil. Un relevo entre dos móviles con relojes distintos sí introduce un salto → se corrige con «sincronizar desde un evento».
- **[Retraso variable al tocar]** → Se ajusta a mano con las herramientas que ya tiene la cronología.
- **[Al perder el control se descartan eventos sin enviar]** → Aceptado por la especificación. Al tomar el control se muestra la hora de la última modificación en la nube, para que quien toma el relevo vea si falta algo.
- **[Si se pierde el enlace de edición, nadie puede seguir anotando]** → Se muestra destacado para compartirlo, y queda guardado en el móvil que creó el partido.
- **[Primera parte con servidor: coste y mantenimiento]** → El plan gratuito y la caché de L5 cubren el uso previsto. Sin servidor, solo fallan el directo y la importación por código; anotar en el móvil sigue funcionando, y siempre queda exportar a ZIP.
- **[La web publicada pasa de la versión congelada a la actual]** → Revisada: en el navegador ya hay alternativa a todo lo que es exclusivo de Windows. Hay que comprobar el aspecto en el móvil del inicio, la pantalla de anotar y la de seguimiento.
- **[Los códigos de lectura son adivinables]** → Hay muchas combinaciones, un límite de consultas y datos no sensibles.

## Migration Plan

Va en la v1.1.0, después de la v1.0.0 (#94). No cambia el esquema de los proyectos, salvo el código de origen, que es opcional y no exige migración. Pasos:

1. Instalar la base de datos desde el Marketplace en el proyecto de Vercel existente.
2. Reactivar el despliegue desde `main`, o publicar a mano en cada versión.
3. Publicar la web con las funciones.
4. Publicar el ejecutable, que apunta a la dirección publicada.

Marcha atrás: volver a publicar la versión anterior de la web. Los partidos de la nube caducan solos.

## Open Questions

Ninguna. La dirección publicada para el enlace corto es `https://volleyscore-studio.vercel.app`, sin dominio propio (decidido al publicar la v1.1.0).
