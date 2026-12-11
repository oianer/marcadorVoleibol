# Proposal

## Why

La pantalla de anotar en directo se queda corta durante un partido real: siempre es oscura (no encaja con la portada, que la persona usuaria ve en claro), con el móvil en horizontal no se puede usar, no hay forma de rehacer lo deshecho ni de corregir nombres, colores o reglas una vez empezado, y al terminar el partido no se ve el resultado de cada set.

## What Changes

- **Claro por defecto**, en anotar y en seguir, con un botón luna/sol bajo «Volver» para pasar a oscuro y volver; la elección se recuerda en cada dispositivo. Sustituye la regla del rediseño de verlas siempre en oscuro.
- **Rehacer**, verde, junto a «Deshacer»: recupera lo deshecho, uno a uno y con su hora real; se pierde al registrar algo nuevo. «Deshacer» sigue habilitado mientras haya algo que deshacer.
- **Tiempo muerto en marcha**: el botón dice «Tiempo muerto · <equipo> · 00:25».
- **Icono de reloj** en lugar de «T. M.» junto a las marcas de tiempos muertos.
- **Saque en cada equipo**: cada zona tiene su indicador de saque, activo en quien saca y apagado en el otro; tocar el apagado pasa el saque. Desaparecen «Saca X · Cambiar» y la fila «¿Quién saca?» entre sets: tocar el indicador elige quién saca y empieza el set.
- **Intercambiar posiciones**: un icono de flechas entre las zonas de los equipos cambia su orden en la pantalla de este dispositivo.
- **Editar el nombre** de un equipo tocándolo.
- **Ajustes** (icono de ruedecita bajo «Compartir»): nombres y colores de los equipos, al mejor de 3 o de 5 y, por set, puntos, diferencia mínima y tiempos muertos, como en «Sets» de la aplicación. Se pueden cambiar en cualquier momento; valen desde el set en curso.
- **Fin del partido**: resumen con el ganador y el resultado de cada set. El botón de estadísticas queda para un cambio posterior.
- **Horizontal**: equipos a izquierda y derecha a toda altura y, en una columna central, el set en curso, intercambiar, «Deshacer» y «Rehacer»; arriba, una franja fina con iconos.
- **BREAKING (formato en la nube)**: el partido guarda sus reglas por set. Los partidos guardados sin ellas se siguen leyendo con las reglas por defecto.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `live-scoring`: disposición de la pantalla (vertical y horizontal), saque por equipo, rehacer, tiempo muerto con nombre, editar nombres, ajustes del partido, intercambiar posiciones y resumen final.
- `live-sharing`: quien sigue el partido ve los nombres, colores y reglas que se cambian mientras se anota.
- `interface-design`: anotar y seguir se ven en claro por defecto y se pueden pasar a oscuro (requisito añadido por `apple-ios-ui-redesign`, que se archiva antes que este cambio).
- `project-import-export`: al importar un partido anotado en la web se conservan sus reglas por set.

## Impact

- **Afecta:** `web/src/domain/live-match.ts` (reglas, rehacer, nombres, colores, intercambio), `web/src/domain/live-cloud.ts` y el analizador de `web/src/import/project-parser.ts` (reglas en la nube, compatibles con lo ya guardado), `web/src/domain/live-import.ts`, `web/src/app/live-view.ts`, `web/src/app/follow-view.ts`, `web/src/components/icons.ts`, `web/src/styles/live.css` y `follow.css`, el servidor compilado en `api/_lib/`, la documentación y, en la #151, las capturas de anotar y seguir.
- **No afecta:** `renderer/` ni el formato del proyecto de escritorio.
- **Orden:** se implementa antes de la #150 (validación del rediseño), para que la validación y las capturas de la #151 ya lo incluyan.
