import { describe, expect, it } from 'vitest';
import { correction, logOf, point, points, s, serve, setEnd, setStart, timeout } from './match-log.testing';
import { currentState, replay } from './match-state';
import type { InitialState, MatchEvent } from './project';
import { proposeSet } from './volleyball-rules';

const state = (...events: MatchEvent[]) => currentState(logOf(events));
const codes = (events: MatchEvent[], initial?: Partial<InitialState>) =>
  replay(logOf(events, initial)).map(({ issues }) => issues.map(({ code }) => code).join());
const at24 = (score = s(24, 23)) => setStart({ score });
/** Set ganado con un solo punto. */
const quickSet = (setNumber: number, team: 'A' | 'B') => [
  setStart({ setNumber, targetPoints: 1, minLead: 1 }),
  point(team),
  setEnd(),
];

describe('reconstrucción del estado', () => {
  it('sin eventos parte de los sets anteriores', () => {
    const log = logOf([], { setNumber: 3, previousSets: { kind: 'won', won: s(1, 1) } });
    expect(currentState(log)).toMatchObject({ set: null, inPlay: false, setsWon: s(1, 1) });
  });

  it('da marcador y saque tras cada evento', () => {
    const steps = replay(logOf([setStart(), ...points('AB'), serve('A'), point('A')]));
    expect(steps.map(({ state }) => [state.set?.score, state.set?.serving])).toEqual([
      [s(0, 0), 'A'],
      [s(1, 0), 'A'],
      [s(1, 1), 'B'],
      [s(1, 1), 'A'],
      [s(2, 1), 'A'],
    ]);
    expect(steps.flatMap(({ issues }) => issues)).toEqual([]);
  });

  it('el set ganado cuenta y deja de estar en juego', () => {
    expect(state(at24())).toMatchObject({ inPlay: true, setsWon: s(0, 0) });
    const won = { inPlay: false, setWinner: 'A', setsWon: s(1, 0), matchWinner: null };
    expect(state(at24(), point('A'))).toMatchObject({ ...won, closed: false });
    expect(state(at24(), point('A'), setEnd())).toMatchObject({ ...won, closed: true });
  });

  it('encadena sets, cada uno con sus reglas, hasta ganar el partido', () => {
    const events = [...quickSet(1, 'A'), ...quickSet(2, 'B'), ...quickSet(3, 'A'), ...quickSet(4, 'A')];
    expect(codes(events).join('')).toBe('');
    expect(state(...events)).toMatchObject({ setsWon: s(3, 1), matchWinner: 'A' });
  });

  it('suma los sets a los anteriores', () => {
    const log = logOf(quickSet(5, 'B'), { previousSets: { kind: 'won', won: s(2, 2) }, setNumber: 5 });
    expect(currentState(log)).toMatchObject({ setsWon: s(2, 3), matchWinner: 'B' });
  });
});

describe('resultados de los sets anteriores', () => {
  const before = (events: MatchEvent[], initial?: Partial<InitialState>) =>
    currentState(logOf(events, initial)).resultsBefore;
  const won = (A: number, B: number) => ({ score: s(A, B), winner: A > B ? 'A' : 'B' });
  const second = setStart({ setNumber: 2 });

  it('parten de los indicados, si se conocen', () => {
    const results = { setNumber: 3, previousSets: { kind: 'results', results: [s(25, 21), s(22, 25)] } } as const;
    expect(before([], results)).toEqual([won(25, 21), won(22, 25)]);
    const only = { setNumber: 3, previousSets: { kind: 'won', won: s(1, 1) } } as const;
    expect(before([], only)).toEqual([]);
    expect(before([...quickSet(3, 'B'), setStart({ setNumber: 4 })], only)).toEqual([won(0, 1)]);
  });

  it('un set entra al empezar el siguiente', () => {
    const first = [at24(), point('A'), setEnd()];
    expect(before(first)).toEqual([]);
    expect(before([...first, second])).toEqual([won(25, 23)]);
    expect(before([...first, second, ...points('AB')])).toEqual([won(25, 23)]);
    const more = [...first, ...quickSet(2, 'B'), ...quickSet(3, 'A'), setStart({ setNumber: 4 })];
    expect(before(more)).toEqual([won(25, 23), won(0, 1), won(1, 0)]);
  });

  it('un set sin terminar no entra', () => {
    expect(before([at24(), second])).toEqual([]);
  });

  it('con el partido terminado no se añade el último', () => {
    const events = [1, 2, 3].flatMap((n) => quickSet(n, 'A'));
    expect(before([...events, setStart({ setNumber: 4 })])).toHaveLength(2);
  });

  it('corregir o deshacer un evento los cambia', () => {
    const log = [at24(), point('A'), correction(26, 24), setEnd(), second];
    expect(before(log)).toEqual([won(26, 24)]);
    expect(before(log.slice(0, -1))).toEqual([]);
  });
});

describe('tiempos muertos', () => {
  const used = (events: MatchEvent[], initial?: Partial<InitialState>) =>
    currentState(logOf(events, initial)).set?.timeouts;

  it('cuentan para quien los pide y no alteran nada más', () => {
    const before = state(setStart(), ...points('AB'));
    const after = state(setStart(), ...points('AB'), timeout('A'));
    expect(after).toEqual({ ...before, set: { ...before.set, timeouts: s(1, 0) } });
  });

  it('el que pasa del máximo se señala según el orden de la lista y no cuenta', () => {
    const events = [setStart(), timeout('A', 30), timeout('B', 40), timeout('A', 20), timeout('A', 10)];
    expect(codes(events)).toEqual(['', '', '', '', 'no_timeouts_left']);
    expect(used(events)).toEqual(s(2, 1));
    expect(codes([setStart({ maxTimeouts: 0 }), timeout('B')])[1]).toBe('no_timeouts_left');
  });

  it('en un set nuevo vuelven a estar todos, con el máximo de ese set', () => {
    const second = setStart({ setNumber: 2, maxTimeouts: 1 });
    const first = [at24(), timeout('A'), timeout('A'), point('A'), setEnd()];
    expect(used([...first, second])).toEqual(s(0, 0));
    expect(codes([...first, second, timeout('A'), timeout('A')]).slice(-2)).toEqual(['', 'no_timeouts_left']);
  });

  it('una corrección los conserva', () => {
    expect(used([setStart(), timeout('B'), correction(9, 9)])).toEqual(s(0, 1));
  });

  it('los ya pedidos al empezar cuentan', () => {
    const initial = { timeouts: s(1, 0) };
    const log = logOf([], initial);
    const events = [setStart(proposeSet(log, 1)), timeout('A'), timeout('A')];
    expect(codes(events, initial)).toEqual(['', '', 'no_timeouts_left']);
    expect(used(events, initial)).toEqual(s(2, 0));
  });

  it('solo con un set en juego', () => {
    expect(codes([timeout('A')])).toEqual(['no_set']);
    const events = [at24(), point('A'), timeout('A'), setEnd(), timeout('B')];
    expect(codes(events)).toEqual(['', '', 'set_finished', '', 'set_finished']);
    expect(used(events)).toEqual(s(0, 0));
  });
});

describe('corrección', () => {
  it('fija un marcador absoluto y conserva el saque', () => {
    const start = setStart({ score: s(10, 7) });
    const full = state(start, point('B'), correction(9, 9));
    expect(full.set).toMatchObject({ score: s(9, 9), serving: 'B' });
    // Editar los puntos anteriores no la altera.
    expect(state(start, ...points('AAB'), correction(9, 9)).set?.score).toEqual(s(9, 9));
    expect(state(start, correction(9, 9), point('A')).set?.score).toEqual(s(10, 9));
  });

  it('puede cerrar el set o, antes de su final, reabrirlo', () => {
    expect(state(at24(), correction(25, 23))).toMatchObject({ setWinner: 'A', setsWon: s(1, 0) });
    expect(state(at24(), point('A'), correction(24, 24))).toMatchObject({
      inPlay: true,
      setsWon: s(0, 0),
    });
  });

  it('no altera un set cerrado ni admite marcadores imposibles', () => {
    expect(codes([at24(), point('A'), setEnd(), correction(1, 1)])[3]).toBe('set_finished');
    expect(codes([at24(), correction(-1, 0)])[1]).toBe('invalid_correction');
    expect(state(at24(), correction(-1, 0)).set?.score).toEqual(s(24, 23));
  });
});

describe('eventos incoherentes', () => {
  it('puntos tras el final del set: se señalan y no alteran el marcador', () => {
    const events = [at24(), ...points('AAB'), setEnd(), point('B'), serve('B')];
    expect(codes(events)).toEqual(['', '', 'set_finished', 'set_finished', '', 'set_finished', 'set_finished']);
    expect(state(...events)).toMatchObject({
      set: { score: s(25, 23), serving: 'A' },
      setsWon: s(1, 0),
    });
  });

  it('final de set sin efecto: no cuenta y el set sigue en juego', () => {
    const events = [at24(), setEnd(), point('B')];
    expect(codes(events)).toEqual(['', 'set_end_without_winner', '']);
    expect(state(...events)).toMatchObject({ inPlay: true, setsWon: s(0, 0), set: { score: s(24, 24) } });
  });

  it('sin set empezado no hay efecto', () => {
    expect(codes([point('A'), serve('B'), correction(1, 1), setEnd()])).toEqual(Array(4).fill('no_set'));
    expect(state(point('A')).set).toBeNull();
  });

  it('un set empieza aunque el anterior no haya terminado', () => {
    const events = [at24(), setEnd(), setStart({ setNumber: 2 }), point('B')];
    expect(codes(events)).toEqual(['', 'set_end_without_winner', 'previous_set_unfinished', '']);
    expect(state(...events)).toMatchObject({ set: { setNumber: 2, score: s(0, 1) }, setsWon: s(0, 0) });
  });

  it('señala números de set inesperados e inicios no válidos', () => {
    expect(codes([...quickSet(1, 'A'), setStart({ setNumber: 3 })])[3]).toBe('unexpected_set_number');
    expect(codes([setStart()], { previousSets: { kind: 'won', won: s(1, 0) } })[0]).toBe('unexpected_set_number');
    expect(codes([setStart({ score: s(25, 20) })])[0]).toBe('invalid_set_start');
  });

  it('no empieza otro set con el partido terminado', () => {
    const events = [1, 2, 3].flatMap((n) => quickSet(n, 'A'));
    events.push(setStart({ setNumber: 4 }), point('B'));
    expect(codes(events).slice(-2)).toEqual(['match_finished', 'set_finished']);
    expect(state(...events)).toMatchObject({ setsWon: s(3, 0), inPlay: false });
  });
});
