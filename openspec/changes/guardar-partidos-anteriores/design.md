# Design

## Context

- «Partidos anteriores» (`web/src/app/live-match-list.ts`) lista los `LiveMatch` de IndexedDB con «Continuar» (o «Abrir») y «Eliminar». Los que la nube ya no tiene se eliminan del dispositivo al abrir la lista (PR #167).
- La web ya exporta proyectos en ZIP (`exportProject`, `exportFileName`, `saveCopy` en `save-copy.ts`), y la aplicación de Windows los importa (`project-import-export`, «Partidos anotados en la web»; «Importar marcador» desde un ZIP).
- `projectsFromLiveMatch(record, { kind: 'match' })` convierte un partido en directo en un proyecto, el mismo que se crea al importar por código.
- `live-share.ts` ya usa `navigator.share` para los enlaces; `shareIcon` existe en `icons.ts`.

## Goals / Non-Goals

**Goals:**
- Conservar un partido en un archivo del dispositivo, y pasarlo a otra persona, antes de que caduque en la nube.
- Que el archivo se pueda llevar a la aplicación de Windows sin pasos nuevos.

**Non-Goals:**
- Importar el archivo de vuelta en la web para seguir anotando.
- Avisar de cuánto le queda a un partido para caducar.
- Guardar varios partidos a la vez.

## Decisions

### D1. El archivo es el ZIP de proyecto

Se reutiliza el formato que ya existe (`docs/formato-proyecto.md`): el partido entero, con `projectsFromLiveMatch(record, { kind: 'match' })` sobre un registro `{ code: match.cloud.code ?? '', match: toCloudMatch(match) }` del partido guardado, y `exportProject`. Así la aplicación de Windows lo importa con lo que ya tiene, sin tiempos de vídeo, y se sitúa después como un partido importado por código. Nombre: `exportFileName`, «AAAA-MM-DD Local – Visitante.zip».

Alternativa descartada: un JSON propio del partido en directo. Obligaría a un importador nuevo en la aplicación de Windows y no aporta nada al usuario.

Si el partido aún no tiene código (nunca llegó a la nube), el proyecto va sin `liveSource` (un código vacío no pasa la validación al importar): no se podrá reconocer como el mismo partido que uno importado por código, lo que es aceptable.

### D2. Descargar

Se llama a `saveCopy(project, null)` (descarga con `<a download>`), sin diálogo de confirmación ni aviso posterior. Durante la preparación del ZIP (medir textos, escudos), el botón queda deshabilitado para no generar dos.

### D3. Compartir

`navigator.share({ files: [new File([zip], name, { type: 'application/zip' })] })`. El botón solo se crea si `navigator.canShare?.({ files: [ficheroDePrueba] })` es verdadero (Web Share nivel 2: Android Chrome, iOS Safari; no en la mayoría de navegadores de escritorio). Además se exige `(pointer: coarse)`: Chrome de escritorio en Windows también admite compartir archivos, y en un ordenador basta con descargar. Cancelar el menú (`AbortError`) no hace nada; con otro error se descarga el archivo.

Chromium puede decir que sí en `canShare` y rechazar después el ZIP con `NotAllowedError` (no figura entre los tipos que admite compartir; informado en terceros, sin confirmar en un dispositivo): la descarga evita un botón que no responde.

En iOS, `navigator.share` exige que la llamada venga de un toque reciente: si preparar el ZIP tarda, el gesto caduca. Por eso, donde hay botón de compartir, el ZIP se prepara al crear la lista, en segundo plano y por partido. Las tipografías del marcador, sin las que no se puede crear, se cargan en el mismo momento: así descargar funciona después sin conexión. Se verifica en un iPhone real.

### D4. Botones

Dos botones de icono de 44 × 44 px (`button--tinted`), con `aria-label` «Descargar» y «Compartir», a la altura del nombre del partido: «Descargar» en el extremo derecho y «Compartir» a su izquierda. Debajo, «Continuar» (con `playIcon`) a la izquierda y «Eliminar» (con `trashIcon`) a la derecha, del mismo tamaño. El icono de descargar es una flecha hacia abajo sobre una bandeja, el mismo dibujo que ya usa importar (`downloadIcon` en `icons.ts`); el de compartir es `shareIcon`.

## Risks / Trade-offs

- [Gesto caducado en iOS al compartir] → D3: preparar antes o reintentar; verificación en dispositivo real.
- [Un partido sin código se importa sin reconocerse como el mismo] → aceptable; casi todos tienen código.
- [El ZIP lleva escudos vacíos] → los partidos en directo no tienen escudos; el proyecto queda igual que al importar por código.

## Migration Plan

Sin migración: no cambia ningún dato guardado ni la nube.
