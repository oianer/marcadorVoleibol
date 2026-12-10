# Design

## Context

- El panel del vídeo (`components/player-panel.ts`) contiene «Modificar diseño» y lo usan «Marcador» y «Cronología». Solo existe en el ejecutable (`player` es `null` en la web).
- `createImportForm` y `createLiveImportForm` guardan proyectos nuevos y navegan a ellos. `projectsFromLiveMatch` ya construye el partido entero o un set.
- `isTyping` (`components/keyboard.ts`) ignora los campos que estén dentro de `.player`, para que allí actúen los atajos.
- El panel del vídeo y las vistas leen los equipos al crearse: si cambian, hay que volver a montar la pantalla.

Motivación en `proposal.md`; comportamiento en la especificación.

## Goals / Non-Goals

**Goals:** una sola lectura de ZIP y de la nube para la pantalla de inicio y el proyecto; la combinación con el proyecto abierto, en funciones puras con pruebas.

**Non-Goals:**
- El campo «Seguir un partido» de la portada web: no es una importación.
- El botón en la web, donde no hay panel del vídeo ni se ofrece trabajar con proyectos.
- Combinar la anotación importada con la que ya hubiera, o importar varios sets sueltos en un proyecto.
- Cambios en el servidor, la API o el formato del proyecto.

## Decisions

### 1. Reconocer código o enlace
Una función pura junto a `normalizeReadCode` (`domain/live-cloud.ts`) que devuelva código, «es un enlace para anotar» o no válido. Primero prueba el texto como código; si no, busca `/v/<código>` o `#/ver/<código>` en cualquier punto del texto, sin distinguir mayúsculas y sin comprobar el dominio, porque solo se usa el código y la consulta va siempre a nuestro servidor. El enlace para anotar (`#/anotar/…`) no lleva el código de lectura, y leerlo por otra vía supondría tomar el control: se rechaza con un mensaje propio. El campo pierde `maxLength` y las mayúsculas automáticas.

### 2. Aplicar lo importado al proyecto
Función pura `(proyecto, importado, { swapTeams, useTeamNames }) → proyecto`, donde `importado` es un `Project` (el del ZIP, o el que da `projectsFromLiveMatch`). Copia `initialState`, `rules`, `events` y `liveSource` (lo quita si el importado no lo tiene); con `useTeamNames`, además `name`, `abbreviation`, `shortName` y `colors` de cada equipo. Todo lo demás es el del proyecto.

Con `swapTeams`, antes se intercambian A y B en el importado: equipos, `initialState` (marcador, saque, tiempos muertos y sets anteriores) y cada evento (`team`, y los marcadores y saque de `set_start` y `score_correction`).

Alternativa descartada: crear un proyecto nuevo copiando el diseño; dejaría dos proyectos y perdería el vídeo elegido.

### 3. Guardar con `store.add`, sin deshacer
`store.add` reemplaza por identificador y borra el historial. Con `store.updateEvents`, «Deshacer» recuperaría los eventos antiguos con el estado inicial y las reglas nuevas, un marcador incoherente. Por eso la importación no se puede deshacer y se avisa antes. Después se lanza `hashchange`, como hace ya `import-form.ts`, para volver a montar la pantalla.

### 4. Interfaz
- `disclosureGroup` para el botón; el botón va en la fila de «Modificar diseño» y el panel desplegado **fuera de la sección `.player`**, para que escribir en el campo no dispare los atajos.
- Los dos formularios se parametrizan con lo que hacen al terminar, en lugar de duplicarlos. En el proyecto, los sets se eligen con botones de opción (uno solo).
- Un diálogo nuevo para la confirmación, con dos casillas («Intercambiar los equipos», «Usar los nombres y colores del partido importado»); `choiceDialog` solo admite botones. La correspondencia de equipos mostrada cambia al marcar la primera.

## Risks / Trade-offs

- [Un proyecto con `liveSource` coincide al volver a importar el partido desde el inicio, y «Reemplazar» lo sustituiría entero, diseño incluido] → es el comportamiento actual de «Reemplazar», que ya avisa de que se pierden los cambios hechos en el programa.
- [Los tiempos de un ZIP pueden ser de otro vídeo] → los avisos de la cronología y «Situar» ya lo cubren.
- [Elegir mal qué equipo es cuál] → la confirmación enseña la correspondencia; se puede repetir la importación intercambiándolos.
