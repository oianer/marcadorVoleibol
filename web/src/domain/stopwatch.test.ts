import { describe, expect, it } from 'vitest';
import {
  adjustStopwatch,
  eventTime,
  IDLE_STOPWATCH,
  stopwatchTime,
  toggleStopwatch,
} from './stopwatch';

const MINUTE = 60_000;
const T1230 = 12.5 * MINUTE;

describe('cronómetro', () => {
  it('no tiene tiempo hasta que se inicia', () => {
    expect(stopwatchTime(IDLE_STOPWATCH, 5000)).toBeNull();
    const running = toggleStopwatch(IDLE_STOPWATCH, 5000);
    expect(stopwatchTime(running, 5000)).toBe(0);
    expect(stopwatchTime(running, 6234.9)).toBe(1234);
  });

  it('tras una pausa continúa desde donde estaba', () => {
    const paused = toggleStopwatch(toggleStopwatch(IDLE_STOPWATCH, 0), 3000);
    expect(stopwatchTime(paused, 3000 + MINUTE)).toBe(3000);
    const resumed = toggleStopwatch(paused, 3000 + MINUTE);
    expect(stopwatchTime(resumed, 4000 + MINUTE)).toBe(4000);
  });

  it('ajustado sin iniciar, avanza desde ese tiempo al iniciarlo', () => {
    const adjusted = adjustStopwatch(IDLE_STOPWATCH, T1230, 100);
    expect(stopwatchTime(adjusted, 9999)).toBe(T1230);
    expect(stopwatchTime(toggleStopwatch(adjusted, 10_000), 12_000)).toBe(T1230 + 2000);
  });

  it('ajustado en marcha, sigue en marcha', () => {
    const adjusted = adjustStopwatch(toggleStopwatch(IDLE_STOPWATCH, 0), T1230, 8000);
    expect(stopwatchTime(adjusted, 9000)).toBe(T1230 + 1000);
  });

  it('no se retrasa si nadie lo consulta durante diez minutos', () => {
    const running = toggleStopwatch(IDLE_STOPWATCH, 1000);
    expect(stopwatchTime(running, 2000)).toBe(1000);
    expect(stopwatchTime(running, 2000 + 10 * MINUTE)).toBe(1000 + 10 * MINUTE);
  });
});

describe('tiempo de un evento nuevo', () => {
  const running = adjustStopwatch(toggleStopwatch(IDLE_STOPWATCH, 0), 1_110_200, 0);

  it('es el del cronómetro, con milisegundos, si no se escribe otro', () => {
    expect(eventTime(' ', null, running, 0)).toEqual({ ok: true, ms: 1_110_200 });
    expect(eventTime('', null, toggleStopwatch(running, 0), 500)).toEqual({ ok: true, ms: 1_110_200 });
  });

  it('prevalece el escrito', () => {
    expect(eventTime('1830', null, running, 0)).toEqual({ ok: true, ms: 1_110_000 });
  });

  it('queda pendiente sin cronómetro ni tiempo escrito', () => {
    expect(eventTime('', null, IDLE_STOPWATCH, 0)).toEqual({ ok: true, ms: null });
  });

  it('un tiempo no válido no se sustituye por el del cronómetro', () => {
    expect(eventTime('12:75', null, running, 0).ok).toBe(false);
    expect(eventTime('12:75', 5000, running, 0).ok).toBe(false);
  });

  it('con un vídeo abierto es su momento, aunque el cronómetro esté en marcha', () => {
    expect(eventTime('', 2_000_200, running, 0)).toEqual({ ok: true, ms: 2_000_200 });
    // El principio del vídeo también es un momento.
    expect(eventTime('', 0, running, 0)).toEqual({ ok: true, ms: 0 });
  });

  it('el escrito prevalece sobre el del vídeo', () => {
    expect(eventTime('1830', 2_000_200, running, 0)).toEqual({ ok: true, ms: 1_110_000 });
  });
});
