# Proposal

## Why

Al anotar en directo, la cuenta atrás de un tiempo muerto dura siempre 30 segundos y la del descanso entre sets, 3 minutos. Es lo habitual, pero hay competiciones y amistosos con otras pausas (por ejemplo, tiempos muertos de 60 segundos o descansos de 5 minutos) y entonces la cuenta atrás no sirve.

## What Changes

- En **Ajustes del partido** (la ruedecita) de «Anotar en directo», un apartado plegado **Pausas**, cerrado por defecto, con la duración del **tiempo muerto** (en segundos) y del **descanso** entre sets (en minutos). Por defecto, 30 s y 3 min: quien no lo abre no nota ningún cambio.
- Las cuentas atrás del tiempo muerto y del descanso usan esas duraciones. Si se cambian con una cuenta atrás en marcha, esta sigue con la duración nueva desde la hora en que empezó.
- Las duraciones se guardan con el partido: se mantienen al recargar, al tomar el control desde otro dispositivo y en «Partidos anteriores». Los partidos ya guardados siguen con 30 s y 3 min.
- Valores fuera de rango se rechazan y se explica cuál, como el resto de ajustes.

Fuera de esta propuesta: el letrero «TIEMPO MUERTO» del vídeo en el estudio sigue durando 30 segundos; las duraciones no pasan al proyecto de escritorio ni cambian el formato del paquete. Tampoco se eligen en el formulario de empezar el partido ni se ven en «Seguir».

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `live-scoring`: las cuentas atrás usan la duración del partido y los ajustes permiten cambiarla en un apartado plegado.

## Impact

- `web/src/domain/live-match.ts`: duraciones opcionales en el partido, con 30 s y 3 min si faltan; `timeoutCountdown`, `setBreakCountdown` y `applySettings`.
- `web/src/domain/live-cloud.ts` y `web/src/import/project-parser.ts` (`parseCloudMatch`): el campo viaja a la nube como opcional; se regenera `api/_lib/server.mjs`. Una versión anterior de la web lo ignora.
- `web/src/components/live-settings.ts`: apartado plegado «Pausas» y su validación.
- Documentación: `docs/documento-funcional.md` (Ajustes del partido) y `docs/guia-de-uso.md` si les afecta; captura nueva de los ajustes con «Pausas» abierto.
- Sin cambios en el renderer ni en el `.exe`, salvo que se regenera con la web nueva.
