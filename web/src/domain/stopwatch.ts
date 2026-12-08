// Cronómetro manual (D4). El tiempo sale de la diferencia de reloj, no de contar ticks.
import type { Milliseconds } from './project';
import { parseTime } from './video-time';

/** `now` es siempre un reloj monótono en milisegundos, como `performance.now()`. */
export type Stopwatch =
  | { readonly status: 'idle' }
  | { readonly status: 'paused'; readonly elapsed: number }
  /** `origin` es el instante del reloj que corresponde al tiempo cero. */
  | { readonly status: 'running'; readonly origin: number };

export const IDLE_STOPWATCH: Stopwatch = { status: 'idle' };

/** Tiempo que marca, o `null` si no se ha iniciado. */
export function stopwatchTime(stopwatch: Stopwatch, now: number): Milliseconds | null {
  switch (stopwatch.status) {
    case 'idle':
      return null;
    case 'paused':
      return Math.floor(stopwatch.elapsed);
    case 'running':
      return Math.floor(now - stopwatch.origin);
  }
}

/** Inicia, pausa o reanuda. */
export function toggleStopwatch(stopwatch: Stopwatch, now: number): Stopwatch {
  switch (stopwatch.status) {
    case 'idle':
      return { status: 'running', origin: now };
    case 'paused':
      return { status: 'running', origin: now - stopwatch.elapsed };
    case 'running':
      return { status: 'paused', elapsed: now - stopwatch.origin };
  }
}

/** Lo pone en un tiempo: si estaba en marcha, sigue desde él; si no, queda en pausa. */
export function adjustStopwatch(stopwatch: Stopwatch, time: Milliseconds, now: number): Stopwatch {
  return stopwatch.status === 'running'
    ? { status: 'running', origin: now - time }
    : { status: 'paused', elapsed: time };
}

export type EventTime =
  | { readonly ok: true; readonly ms: Milliseconds | null }
  | { readonly ok: false; readonly error: string };

/**
 * Tiempo de un evento nuevo: el escrito; si no hay, el del vídeo abierto (`videoMs`, `null` si no
 * lo hay); si tampoco, el del cronómetro; y si no está iniciado, pendiente.
 */
export function eventTime(
  written: string,
  videoMs: Milliseconds | null,
  stopwatch: Stopwatch,
  now: number,
): EventTime {
  if (written.trim()) return parseTime(written);
  return { ok: true, ms: videoMs ?? stopwatchTime(stopwatch, now) };
}
