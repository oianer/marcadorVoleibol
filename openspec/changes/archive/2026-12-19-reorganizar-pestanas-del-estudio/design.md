# Design

## Context

- `routes.ts` define las secciones en `SECTIONS`; una sección desconocida ya lleva a «Partido».
- `sets-view.ts` reúne en un solo formulario las reglas (por set), «Jugar todos los sets» y el estado inicial, y los valida juntos con `checkSets`, porque el estado inicial depende de las reglas. Guarda en cuanto el conjunto es válido.
- `match-view.ts` tiene los datos, el selector de formato (`withBestOf` + `validateInitialState`) y `presentationCard` (portada, alineación, duraciones, avisos y `createPresentationPreview`).
- `scoreboard-view.ts` tiene la tarjeta de inicio de set con «Modificar los puntos de partida», que despliega marcador inicial y tiempos muertos del set propuesto, y la elección de saque.
- `design-view.ts` pone en la columna izquierda la vista previa (`createDesignPreview`, que ya incluye «Resolución» y «Momento») y «Modificar valores marcador»; en ancho, esa columna es `sticky`.
- El modelo guarda `rules.sets` por set; el paquete y el renderer no cambian.

## Goals / Non-Goals

**Goals:**
- Repartir «Sets» entre «Partido» y «Marcador» reutilizando su validación, sin tocar el modelo.
- Mover la portada y la alineación a «Diseño» sin cambiar cómo funcionan.

**Non-Goals:**
- Pausas (duración del tiempo muerto, tiempo entre sets) en el estudio.
- Cambios en anotar en directo, cuyos ajustes de sets y pausas siguen igual.
- Editar el estado inicial con el primer set ya empezado (ver Riesgos).

## Decisions

### D1. Dos piezas a partir de `sets-view.ts`
Se separa en un formulario de reglas para «Formato» (en `match-view.ts`) y un formulario de estado inicial para el panel de inicio de set (en `scoreboard-view.ts`). Cada uno valida con `checkSets` el conjunto formado por lo que edita y lo guardado de la otra parte, y muestra solo los avisos de su parte (`rules` o `start`). `sets-view.ts` desaparece; `sets-check.ts` se conserva.
- Alternativa descartada: mantener un único componente y montarlo dos veces ocultando partes; arrastra campos que no se ven y validaciones cruzadas confusas.

### D2. De los campos al modelo
- «Puntos set normal» → `targetPoints` de todos los sets salvo el decisivo; «Puntos último set» → el decisivo; «Diferencia…» y «Número tiempos muertos» → todos los sets. En un amistoso, el único set.
- Al abrir, se muestran los valores del set 1 y del decisivo. Si los sets normales tenían objetivos distintos, al guardar cualquier cambio todos toman el mostrado (escenario de `volleyball-rules`).
- «Según reglas oficiales» se muestra marcado si `rules.sets` coincide con `defaultSetRules(bestOf)` y no hay `playAllSets`. Al marcarlo se guarda `defaultSetRules(bestOf)` sin `playAllSets`, con la comprobación de `playAllSetsProblem` (si falla, sigue desmarcado y se avisa).
- Desmarcarlo no guarda nada: los campos salen con los valores oficiales, que son los guardados.

### D3. Texto de las reglas oficiales
Un texto fijo por formato en `sets-check.ts` (sustituye a `officialRulesText`): el de 3 y 5 es el de la propuesta; el de amistoso, el que ya tenía «Sets». Discreto (`muted`), debajo del interruptor, y se oculta al desmarcar.

### D4. El estado inicial en «Marcador»
- Solo mientras no hay ningún `set_start`: el botón «El vídeo no comienza con el principio del partido» sustituye a «Modificar los puntos de partida» en la tarjeta del set propuesto y despliega el formulario de estado inicial (set, marcador, tiempos muertos y sets anteriores). Desplegado, sustituye también al formulario pequeño de marcador y tiempos muertos.
- El saque es la elección «Saca» que ya tiene la tarjeta: antes del primer set, cambiarla guarda `initialState.serving`. No se repite en el formulario.
- Cada cambio válido guarda y la tarjeta se recalcula (set propuesto y botón destacado «Empezar el set N desde X-Y»). Se conserva la confirmación cuando se empieza con un marcador distinto del indicado (textos: «el estado inicial» en lugar de «Sets»).
- El botón se ve desplegado al entrar si el estado guardado no es set 1, 0-0 y sin tiempos muertos.

### D5. Formato y estado inicial incompatibles
El aviso del selector de formato deja de decir «Ajústalo antes en Sets»: sin sets empezados dice «Ajústalo antes en Marcador, en "El vídeo no comienza con el principio del partido".»; con sets empezados, solo el motivo.

### D6. «Diseño»
- `presentationCard` sale de `match-view.ts` a un componente propio y se monta en la columna izquierda de `design-view.ts`, tras los nodos de `createDesignPreview` y el botón. Su vista previa sigue siendo `createPresentationPreview`, con el `player` y los patrocinadores del contexto.
- En ancho, la columna izquierda deja de ser `sticky`: con la portada debajo es más alta que la ventana y quedaría tapada. En estrecho, el orden es: diseños guardados, vista previa (que sigue fija arriba), ajustes del marcador y, al final, portada y alineación.
- Alternativa descartada: columna izquierda fija con su propio desplazamiento; dos barras de desplazamiento en la misma pantalla.

### D7. Botón «Patrocinadores» en el inicio
`home-view.ts` y `disputed-view.ts` crean el botón oculto y lo muestran si `sponsors.list()` no está vacía (consulta asíncrona al montar la vista; como la vista se rehace al volver al inicio, refleja altas y bajas sin suscripción).

### D8. Rutas
Se quita `sets` de `SECTIONS`; `parseHash` ya manda las secciones desconocidas a «Partido». Se ajustan los textos que mencionan «Sets» (`scoreboard-view.ts`, `design-controls.ts`).

### D9. «Sugerencias»
Solo cambia el texto visible de la fila de la paleta en `teams-view.ts`; la etiqueta accesible pasa a «Colores sugeridos por el escudo del equipo X».

## Risks / Trade-offs

- [Con el primer set empezado ya no se puede cambiar el estado inicial, ni escribir los resultados de los sets anteriores, que antes se podían en «Sets».] → El aviso de «Diseño» sobre resultados que faltan dirá que se escriben en «Marcador» antes de empezar el primer set; para cambiarlos después hay que deshacer su inicio. Si molesta, un cambio aparte añadirá un acceso.
- [Proyectos con objetivos distintos en sets normales pierden esa diferencia al tocar el formato.] → Solo al guardar un cambio, nunca al abrir; escenario en la especificación.
- [La vista previa del marcador ya no queda fija en ancho mientras se baja por los ajustes.] → Los ajustes de la derecha siguen empezando a la altura de la vista previa; se revisa en la verificación a mano.
- [Cambios sin archivar tocan los mismos requisitos.] → Archivar este cambio después de `patrocinadores-en-el-video`, `colores-desde-el-escudo`, `jugar-todos-los-sets`, `retoques-del-estudio` y `portada-personalizable`.

## Migration Plan

Sin migración de datos. Las direcciones guardadas de «Sets» llevan a «Partido». Se publica la web y, cuando se pida, se regenera el `.exe`.
