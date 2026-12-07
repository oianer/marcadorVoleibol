import { describe, expect, it } from 'vitest';
import { checkEvents } from './event-issues';
import { logOf, point, setEnd, setStart } from './match-log.testing';
import type { Milliseconds } from './project';

const codes = (times: (Milliseconds | null)[], videoDurationMs: Milliseconds | null = null) => {
  const [first = null, ...rest] = times;
  const log = logOf([setStart({}, first), ...rest.map((time) => point('A', time))]);
  return checkEvents({ ...log, match: { videoDurationMs } }).map(({ issues }) =>
    issues.map(({ code }) => code).join(),
  );
};

describe('inconsistencias', () => {
  it('no señala tiempos en orden, aunque coincidan', () => {
    expect(codes([0, 10, 10, 20])).toEqual(['', '', '', '']);
  });

  it('señala los ausentes', () => {
    expect(codes([0, null])).toEqual(['', 'time_missing']);
  });

  it('señala los negativos', () => {
    expect(codes([-1, 0])).toEqual(['time_negative', '']);
  });

  it('señala los anteriores al que les precede, saltando los ausentes', () => {
    expect(codes([0, 50, 20, 30])).toEqual(['', '', 'time_out_of_order', '']);
    expect(codes([0, 50, null, 20])).toEqual(['', '', 'time_missing', 'time_out_of_order']);
  });

  it('señala los posteriores al final del vídeo, si se indicó', () => {
    const [end, late] = [5_400_000, 5_460_000];
    expect(codes([0, end, late], end)).toEqual(['', '', 'time_after_video_end']);
    expect(codes([0, late])).toEqual(['', '']);
  });

  it('reúne las de tiempo y las de reglas en el evento', () => {
    const log = logOf([setStart({}, 10), setEnd(5)]);
    const steps = checkEvents({ ...log, match: { videoDurationMs: null } });
    expect(steps[1]?.issues.map(({ code }) => code)).toEqual([
      'time_out_of_order',
      'set_end_without_winner',
    ]);
  });
});
