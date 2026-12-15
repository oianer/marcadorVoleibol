// Partido amistoso en el dominio (partido-amistoso, D1-D4): reglas, cierre de sets, fin y empate,
// comparado con lo que hacen los partidos al mejor de 3 y de 5.
import { describe, expect, it } from 'vitest';
import { defaultSetRules, withBestOf } from './create-project';
import { friendlyLogOf, logOf, matchEnd, point, points, s, setEnd, setStart } from './match-log.testing';
import { currentState, replay } from './match-state';
import type { InitialState, MatchEvent, MatchRules } from './project';
import { proposeSet, setRules, validateInitialState } from './volleyball-rules';

const FRIENDLY: MatchRules = { bestOf: 'friendly', sets: defaultSetRules('friendly') };
const friendly = (...events: MatchEvent[]) => currentState(friendlyLogOf(events));
const official = (...events: MatchEvent[]) => currentState(logOf(events));
const codes = (log: ReturnType<typeof friendlyLogOf>) =>
  replay(log).flatMap(({ issues }) => issues.map(({ code }) => code));
/** Set `setNumber` que va `score` al cerrarlo. */
const cutSet = (setNumber: number, A: number, B: number) => [
  setStart({ setNumber, score: s(A, B) }),
  setEnd(),
];

describe('reglas del amistoso', () => {
  it('una regla común a 25 con diferencia de 2 para cualquier set, sin decisivo', () => {
    expect(FRIENDLY.sets).toEqual([{ targetPoints: 25, minLead: 2, maxTimeouts: 2 }]);
    const project = { rules: FRIENDLY, initialState: friendlyLogOf([]).initialState };
    expect(proposeSet(project, 5)).toMatchObject({ setNumber: 5, targetPoints: 25, minLead: 2 });
    expect(proposeSet(project, 40)).toMatchObject({ setNumber: 40, targetPoints: 25 });
    expect(setRules({ bestOf: 'friendly', sets: [{ targetPoints: 21, minLead: 1, maxTimeouts: 1 }] }, 9))
      .toEqual({ targetPoints: 21, minLead: 1, maxTimeouts: 1 });
  });

  it('al pasar a amistoso, la regla del primer set es la común; al volver, la de los no decisivos', () => {
    const custom = { targetPoints: 21, minLead: 2, maxTimeouts: 1 };
    const five: MatchRules = { bestOf: 5, sets: [custom, ...defaultSetRules(5).slice(1)] };
    expect(withBestOf(five, 'friendly')).toEqual({ bestOf: 'friendly', sets: [custom] });
    expect(withBestOf({ bestOf: 'friendly', sets: [custom] }, 3)).toEqual({
      bestOf: 3,
      sets: [custom, custom, defaultSetRules(3)[2]],
    });
  });

  it('un amistoso no termina al ganar sets', () => {
    const won = (setNumber: number) => [setStart({ setNumber, score: s(24, 0) }), point('A'), setEnd()];
    const state = friendly(...won(1), ...won(2), ...won(3));
    expect(state).toMatchObject({ setsWon: s(3, 0), finished: false, matchWinner: null, nextSet: 4 });
    // Al mejor de 5, el tercero termina el partido.
    expect(official(...won(1), ...won(2), ...won(3))).toMatchObject({ finished: true, matchWinner: 'A', nextSet: null });
  });
});

describe('cerrar un set de un amistoso', () => {
  it('cortado: lo gana quien va por delante', () => {
    const state = friendly(...cutSet(1, 18, 15));
    expect(state).toMatchObject({ closed: true, setWinner: 'A', setsWon: s(1, 0), nextSet: 2 });
    expect(state.setResult).toEqual({ score: s(18, 15), winner: 'A' });
  });

  it('empatado: sin ganador, cuenta como jugado y el siguiente es el set 3', () => {
    const state = friendly(...cutSet(1, 25, 20), ...cutSet(2, 20, 20));
    expect(state).toMatchObject({ closed: true, setWinner: null, setsWon: s(1, 0), nextSet: 3 });
    expect(state.setResult).toEqual({ score: s(20, 20), winner: null });
    const next = friendly(...cutSet(1, 25, 20), ...cutSet(2, 20, 20), setStart({ setNumber: 3 }));
    expect(next.resultsBefore).toEqual([
      { score: s(25, 20), winner: 'A' },
      { score: s(20, 20), winner: null },
    ]);
    expect(next.setsPlayedBefore).toBe(2);
  });

  it('con 0-0 no se cierra', () => {
    const log = friendlyLogOf([setStart(), setEnd()]);
    expect(codes(log)).toEqual(['set_end_empty']);
    expect(currentState(log)).toMatchObject({ closed: false, inPlay: true });
  });

  it('al mejor de 5, con 18-15 no se cierra', () => {
    const log = logOf([setStart({ score: s(18, 15) }), setEnd()]);
    expect(codes(log)).toEqual(['set_end_without_winner']);
    expect(currentState(log)).toMatchObject({ closed: false, inPlay: true });
  });

  it('el siguiente set con otro número se señala', () => {
    const log = friendlyLogOf([...cutSet(1, 20, 20), setStart({ setNumber: 3 })]);
    expect(codes(log)).toEqual(['unexpected_set_number']);
  });
});

describe('fin de un amistoso', () => {
  it('gana quien tiene más sets', () => {
    const events = [...cutSet(1, 25, 20), ...cutSet(2, 10, 25), ...cutSet(3, 18, 15), ...cutSet(4, 25, 3)];
    expect(friendly(...events, matchEnd())).toMatchObject({ finished: true, matchWinner: 'A', nextSet: null });
  });

  it('con los mismos sets, empate; también si todos acabaron empatados', () => {
    const events = [...cutSet(1, 25, 20), ...cutSet(2, 10, 25), ...cutSet(3, 18, 15), ...cutSet(4, 1, 2)];
    expect(friendly(...events, matchEnd())).toMatchObject({ finished: true, matchWinner: null, setsWon: s(2, 2) });
    expect(friendly(...cutSet(1, 5, 5), matchEnd())).toMatchObject({ finished: true, matchWinner: null, setsWon: s(0, 0) });
  });

  it('después no se suman puntos ni empiezan sets', () => {
    const log = friendlyLogOf([...cutSet(1, 18, 15), matchEnd(), point('B'), setStart({ setNumber: 2 })]);
    expect(codes(log)).toEqual(['set_finished', 'match_finished']);
    expect(currentState(log)).toMatchObject({ finished: true, matchWinner: 'A', setsWon: s(1, 0) });
  });

  it('con un set en juego, antes de empezar o dos veces no tiene efecto', () => {
    expect(codes(friendlyLogOf([setStart({ score: s(3, 1) }), matchEnd()]))).toEqual(['match_end_in_set']);
    expect(codes(friendlyLogOf([matchEnd()]))).toEqual(['match_end_in_set']);
    expect(codes(friendlyLogOf([...cutSet(1, 3, 1), matchEnd(), matchEnd()]))).toEqual(['match_finished']);
    expect(friendly(setStart({ score: s(3, 1) }), matchEnd())).toMatchObject({ finished: false, inPlay: true });
  });

  it('quitarlo vuelve al descanso, listo para el siguiente set', () => {
    const events = [...cutSet(1, 18, 15), matchEnd()];
    expect(friendly(...events.slice(0, -1))).toMatchObject({ finished: false, closed: true, nextSet: 2 });
  });

  it.each([3, 5] as const)('al mejor de %i no tiene efecto', (bestOf) => {
    const log = { ...logOf([setStart({ score: s(24, 0) }), point('A'), setEnd(), matchEnd()]), rules: { bestOf, sets: defaultSetRules(bestOf) } };
    expect(codes(log)).toEqual(['match_end_not_friendly']);
    expect(currentState(log)).toMatchObject({ finished: false, matchWinner: null, nextSet: 2 });
  });
});

describe('estado inicial de un amistoso', () => {
  const check = (initial: Partial<InitialState>) =>
    validateInitialState(FRIENDLY, { ...friendlyLogOf([]).initialState, ...initial });

  it('cualquier set de 1 a 99', () => {
    expect(check({ setNumber: 7, previousSets: { kind: 'won', won: s(3, 3) } })).toEqual([]);
    expect(check({ setNumber: 99, previousSets: { kind: 'won', won: s(0, 0) } })).toEqual([]);
    expect(check({ setNumber: 100, previousSets: { kind: 'won', won: s(0, 0) } })).toEqual([
      'El número de set debe estar entre 1 y 99.',
    ]);
  });

  it('sets ganados que sumen como mucho uno menos: la diferencia, empatados', () => {
    expect(check({ setNumber: 4, previousSets: { kind: 'won', won: s(1, 1) } })).toEqual([]);
    expect(check({ setNumber: 4, previousSets: { kind: 'won', won: s(3, 1) } })).toEqual([
      'Para empezar en el set 4, los sets ganados no pueden sumar más de 3.',
    ]);
    // Al mejor de 5, tienen que sumar exactamente.
    const five = { bestOf: 5, sets: defaultSetRules(5) } as const;
    expect(validateInitialState(five, { ...logOf([]).initialState, setNumber: 4, previousSets: { kind: 'won', won: s(1, 1) } }))
      .toHaveLength(1);
  });

  it('resultados anteriores con empates, cortados y no 0-0', () => {
    const results = (...list: ReturnType<typeof s>[]) => ({ kind: 'results', results: list }) as const;
    expect(check({ setNumber: 3, previousSets: results(s(20, 20), s(18, 15)) })).toEqual([]);
    expect(check({ setNumber: 3, previousSets: results(s(0, 0), s(18, 15)) })).toEqual([
      'El resultado del set 1 (0-0) no es el de un set terminado.',
    ]);
    const state = currentState(friendlyLogOf([], { setNumber: 3, previousSets: results(s(20, 20), s(18, 15)) }));
    expect(state).toMatchObject({ setsWon: s(1, 0), setsPlayedBefore: 2, nextSet: 3 });
  });

  it('la regla común es una sola', () => {
    expect(validateInitialState({ bestOf: 'friendly', sets: defaultSetRules(3) }, friendlyLogOf([]).initialState))
      .toEqual(['Debe indicarse la regla común de los sets.']);
  });
});

describe('los partidos al mejor de 3 y de 5 siguen igual', () => {
  it('los puntos de más, el cierre y el siguiente set', () => {
    expect(official(setStart({ score: s(24, 23) }), ...points('A'), setEnd())).toMatchObject({
      closed: true,
      setWinner: 'A',
      setResult: { score: s(25, 23), winner: 'A' },
      nextSet: 2,
      finished: false,
    });
  });
});
