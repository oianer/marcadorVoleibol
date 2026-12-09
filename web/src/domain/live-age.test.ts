import { describe, expect, it } from 'vitest';
import { formatAge } from './live-age';

describe('antigüedad de los datos', () => {
  it.each([
    [0, 'ahora'],
    [9_999, 'ahora'],
    [40_000, 'hace 40 s'],
    [59_999, 'hace 59 s'],
    [60_000, 'hace 1 min'],
    [5 * 60_000 + 30_000, 'hace 5 min'],
    [2 * 3_600_000, 'hace 2 h'],
  ])('%i ms → %s', (ms, text) => {
    expect(formatAge(ms)).toBe(text);
  });

  it('un reloj adelantado respecto al de quien anota no da negativos', () => {
    expect(formatAge(-30_000)).toBe('ahora');
  });
});
