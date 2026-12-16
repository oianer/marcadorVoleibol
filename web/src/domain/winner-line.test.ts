import { describe, expect, it } from 'vitest';
import { s } from './match-log.testing';
import { winnerLine } from './winner-line';

const name = (team: 'A' | 'B') => (team === 'A' ? 'Ibaiondo' : 'Leonas');

describe('winnerLine', () => {
  it('al mejor de 3 con todos los sets, 2-0: queda 1 set', () => {
    expect(winnerLine(s(2, 0), { bestOf: 3, playAllSets: true }, name)).toBe('Ganador: Ibaiondo · queda 1 set');
  });

  it('al mejor de 5 con todos los sets, 0-3: quedan 2 sets', () => {
    expect(winnerLine(s(0, 3), { bestOf: 5, playAllSets: true }, name)).toBe('Ganador: Leonas · quedan 2 sets');
  });

  it('sin ganador, o con el último set cerrado, no hay línea', () => {
    expect(winnerLine(s(1, 0), { bestOf: 3, playAllSets: true }, name)).toBeNull();
    expect(winnerLine(s(2, 1), { bestOf: 3, playAllSets: true }, name)).toBeNull();
  });

  it('sin la opción o en un amistoso, nunca', () => {
    expect(winnerLine(s(2, 0), { bestOf: 3 }, name)).toBeNull();
    expect(winnerLine(s(5, 0), { bestOf: 'friendly' }, name)).toBeNull();
  });
});
