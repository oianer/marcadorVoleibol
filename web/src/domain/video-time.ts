import type { Milliseconds } from './project';

export type ParsedTime =
  | { readonly ok: true; readonly ms: Milliseconds }
  | { readonly ok: false; readonly error: string };

/** `18`, `1830` o `11830`: las dos últimas cifras son segundos; las anteriores, minutos; el resto, horas. */
const QUICK = /^(?:(?:(\d{1,3})(?=\d{4}))?(\d{1,2})(?=\d{2}))?(\d{1,2})(?:[.,](\d{1,3}))?$/;
/** `18:30`, `1:18:30.250`. */
const FULL = /^(?:(\d{1,3}):(?=\d{2}:))?(\d{1,3}):(\d{2})(?:[.,](\d{1,3}))?$/;

/** Interpreta un tiempo de vídeo escrito por el usuario. */
export function parseTime(text: string): ParsedTime {
  const input = text.trim();
  if (!input) return invalid('Escribe un tiempo.');
  if (/^[-−]/.test(input)) return invalid('El tiempo no puede ser negativo.');
  const match = QUICK.exec(input) ?? FULL.exec(input);
  if (!match) return invalid('Escribe el tiempo como 18:30, 1:18:30.250 o 1830.');

  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3]);
  // Sin horas, `75:30` no es ambiguo.
  const minutesMayExceed = match[1] === undefined && input.includes(':');
  if (seconds > 59) return invalid('Los segundos deben estar entre 0 y 59.');
  if (minutes > 59 && !minutesMayExceed) return invalid('Los minutos deben estar entre 0 y 59.');

  const ms = Number((match[4] ?? '').padEnd(3, '0'));
  return { ok: true, ms: ((hours * 60 + minutes) * 60 + seconds) * 1000 + ms };
}

/**
 * Cuánto desplazar: `1,5`, `-2` o `+90` son segundos; con dos puntos, como un tiempo (`-1:30`).
 */
export function parseOffset(text: string): ParsedTime {
  const [, sign, amount = ''] = /^([+\-−]?)\s*(.*)$/.exec(text.trim())!;
  const seconds = /^(\d{1,6})(?:[.,](\d{1,3}))?$/.exec(amount);
  const parsed: ParsedTime | null = seconds
    ? { ok: true, ms: Number(seconds[1]) * 1000 + Number((seconds[2] ?? '').padEnd(3, '0')) }
    : amount.includes(':')
      ? parseTime(amount)
      : null;
  if (!parsed?.ok) return invalid('Escribe cuánto desplazar, como 1,5 o -2 (segundos) o 1:30.');
  return { ok: true, ms: sign === '-' || sign === '−' ? -parsed.ms : parsed.ms };
}

/** `18:30.000` o `1:18:30.250`. */
export function formatTime(time: Milliseconds): string {
  const total = Math.abs(time);
  const hours = Math.floor(total / 3_600_000);
  const minutes = Math.floor(total / 60_000) % 60;
  const seconds = Math.floor(total / 1000) % 60;
  const pad = (value: number, length = 2) => String(value).padStart(length, '0');
  return [
    time < 0 ? '-' : '',
    hours > 0 ? `${hours}:${pad(minutes)}` : pad(minutes),
    `:${pad(seconds)}.${pad(total % 1000, 3)}`,
  ].join('');
}

function invalid(error: string): ParsedTime {
  return { ok: false, error };
}
