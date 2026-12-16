import { describe, expect, it } from 'vitest';
import { s } from './match-log.testing';
import { createLiveMatch, closeSet, scorePoint, viewLiveMatch, type LiveMatch } from './live-match';
import { setWonText, winnerLine } from './winner-line';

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

describe('setWonText', () => {
  const score = { A: 25, B: 20 };

  it('con todos los sets, el set que da el partido lo dice', () => {
    expect(setWonText('A', score, s(1, 0), { bestOf: 3, playAllSets: true }, name)).toBe(
      'Ibaiondo gana el set 25-20 y el partido.',
    );
  });

  it('el primer set, o un set con el partido ya ganado, no', () => {
    expect(setWonText('A', score, s(0, 0), { bestOf: 3, playAllSets: true }, name)).toBe('Ibaiondo gana el set 25-20.');
    expect(setWonText('B', { A: 20, B: 25 }, s(2, 0), { bestOf: 3, playAllSets: true }, name)).toBe(
      'Leonas gana el set 25-20.',
    );
  });

  it('sin la opción o en un amistoso, nunca', () => {
    expect(setWonText('A', score, s(1, 0), { bestOf: 3 }, name)).toBe('Ibaiondo gana el set 25-20.');
    expect(setWonText('A', score, s(2, 0), { bestOf: 'friendly' }, name)).toBe('Ibaiondo gana el set 25-20.');
  });
});

describe('línea del ganador al anotar', () => {
  const match = createLiveMatch({
    teams: { A: { name: 'Ibaiondo', color: '#1d4ed8' }, B: { name: 'Leonas', color: '#b91c1c' } },
    bestOf: 3,
    playAllSets: true,
    firstServe: 'A',
  });
  const win = (current: LiveMatch, team: 'A' | 'B') =>
    closeSet(team.repeat(25).split('').reduce((next) => scorePoint(next, team), current));
  const line = (current: LiveMatch) => winnerLine(viewLiveMatch(current).state.setsWon, current.rules, name);

  it('aparece al cerrar el set que da el ganador y desaparece al terminar', () => {
    const one = win(match, 'A');
    expect(line(one)).toBeNull();
    const two = win(one, 'A');
    expect(line(two)).toBe('Ganador: Ibaiondo · queda 1 set');
    expect(line(win(two, 'B'))).toBeNull();
  });
});
