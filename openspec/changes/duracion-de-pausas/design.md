# Design

## Context

Las cuentas atrás salen de la hora del evento que las arranca más una duración fija (`TIMEOUT_MS = 30_000`, `SET_BREAK_MS = 180_000` en `web/src/domain/live-match.ts`); no se guardan. Los ajustes del partido (`live-settings.ts`) editan equipos y reglas y se aplican en una sola revisión con `applySettings`. El partido viaja a la nube como `CloudMatch`, cuyo analizador (`parseCloudMatch`) ignora campos desconocidos y admite campos opcionales, como ya hizo `rules`.

El letrero «TIEMPO MUERTO» del vídeo usa otra constante (`TIMEOUT_NOTICE_MS` en `timeline.ts`) y queda fuera (ver proposal.md).

## Goals / Non-Goals

**Goals:**
- Duraciones por partido, con valores por defecto que no cambian nada a quien no las toque.
- Compatibilidad con partidos guardados y con versiones anteriores de la web.

**Non-Goals:**
- Llevar las duraciones al proyecto de escritorio o al paquete.
- Mostrar las cuentas atrás en «Seguir».

## Decisions

**P1. Campo opcional `pauses` en `LiveMatch`.** `{ timeoutMs, setBreakMs }`, opcional; si falta, 30 000 y 180 000 (función `matchPauses(match)`). Se guarda solo si se cambia alguna, para que los partidos sin cambios queden igual que hoy. Alternativa descartada: preferencia del dispositivo, porque se perdería al tomar el control desde otro móvil y valdría para partidos con otras pausas.

**P2. Viaja a la nube como opcional.** `toCloudMatch` lo incluye y `cloudMatch` lo analiza con `optional(..., undefined)`, validando los rangos. Una web anterior lo ignora (su analizador descarta lo desconocido) y, al tomar el control con ella, se perdería: aceptable, porque la web se actualiza al recargar. Se regenera `api/_lib/server.mjs`.

**P3. Las cuentas atrás leen la duración del partido.** `timeoutCountdown` y `setBreakCountdown` usan `matchPauses(match)`; como la cuenta sale de la hora del evento, un cambio con una cuenta en marcha se refleja solo (el escenario de 00:50). `ScoredMatch` incorpora `pauses`.

**P4. Ajustes: `<details>` «Pausas» cerrado.** Igual que el resto de opciones plegadas de la aplicación. Dos campos numéricos: «Tiempo muerto» en segundos (10-300) y «Descanso» en minutos (1-15, enteros), con la unidad junto al campo y textos breves. Se valida con el resto de ajustes al guardar y se explica el valor no válido. Los minutos enteros bastan para los casos conocidos; si hiciera falta 2:30, se cambia el campo sin tocar el modelo, que guarda milisegundos.

**P5. `applySettings` sin efecto en rehacer.** Cambiar las pausas suma una revisión como los nombres y colores, y no vacía lo que se puede rehacer, porque no altera el marcador.

## Risks / Trade-offs

- [Tomar el control con una web en caché pierde las pausas] → La web nueva se carga al recargar; el valor por defecto es el habitual.
- [Este cambio modifica «Cuentas atrás», que también cambia `live-scoring-console-v2`, sin archivar] → Archivar `live-scoring-console-v2` antes que este; el texto de partida es el suyo.
