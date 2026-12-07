// Deshacer y rehacer: versiones de la lista de eventos anteriores y posteriores a la actual.
import type { EventList } from './event-list';

export interface EventHistory {
  readonly past: readonly EventList[];
  readonly future: readonly EventList[];
}

export interface HistoryMove {
  readonly history: EventHistory;
  /** La versión que pasa a ser la actual. */
  readonly events: EventList;
}

export const EMPTY_HISTORY: EventHistory = { past: [], future: [] };

/** Guarda la versión actual antes de cambiarla. Lo deshecho ya no se puede rehacer. */
export function remember({ past }: EventHistory, current: EventList): EventHistory {
  return { past: [...past, current], future: [] };
}

/** `null` si no hay nada que deshacer. */
export function undo({ past, future }: EventHistory, current: EventList): HistoryMove | null {
  const events = past.at(-1);
  if (!events) return null;
  return { history: { past: past.slice(0, -1), future: [current, ...future] }, events };
}

/** `null` si no hay nada que rehacer. */
export function redo({ past, future }: EventHistory, current: EventList): HistoryMove | null {
  const [events, ...rest] = future;
  if (!events) return null;
  return { history: { past: [...past, current], future: rest }, events };
}
