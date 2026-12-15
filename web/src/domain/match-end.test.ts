import { describe, expect, it } from 'vitest';
import { isDraw, matchEndResult, matchEndTitle } from './match-end';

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

describe('empate', () => {
  it('con los mismos sets, el local va primero con sus puntos delante', () => {
    const result = matchEndResult({ A: 2, B: 2 }, sets([25, 20], [22, 25], [25, 23], [19, 25]));
    expect(result.order).toEqual(['A', 'B']);
    expect(result.partials.join(' / ')).toBe('25-20 / 22-25 / 25-23 / 19-25');
  });

  it('solo un partido terminado sin ganador es un empate', () => {
    expect(isDraw(true, null)).toBe(true);
    expect(isDraw(true, 'A')).toBe(false);
    expect(isDraw(false, null)).toBe(false);
  });

  it('el título de la ventana', () => {
    expect(matchEndTitle(true)).toBe('Empate');
    expect(matchEndTitle(false)).toBe('Partido terminado');
  });
});
