import { describe, expect, it } from 'vitest';
import { matchEndResult } from './match-end';

const sets = (...scores: [number, number][]) => scores.map(([A, B]) => ({ score: { A, B } }));

describe('matchEndResult', () => {
  it('con el local ganador, primero el local y sus puntos delante', () => {
    const result = matchEndResult({ A: 3, B: 1 }, sets([25, 20], [23, 25], [25, 18], [25, 21]));
    expect(result.order).toEqual(['A', 'B']);
    expect(result.partials.join(' / ')).toBe('25-20 / 23-25 / 25-18 / 25-21');
  });

  it('con el visitante ganador, primero el visitante y sus puntos delante', () => {
    const result = matchEndResult({ A: 0, B: 3 }, sets([20, 25], [23, 25], [13, 15]));
    expect(result.order).toEqual(['B', 'A']);
    expect(result.partials).toEqual(['25-20', '25-23', '15-13']);
  });
});
