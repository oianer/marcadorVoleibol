// «Jugar todos los sets» (`jugar-todos-los-sets`): hay ganador antes de que termine el partido.
import { describe, expect, it } from 'vitest';
import { defaultSetRules, withBestOf, withPlayAllSets } from './create-project';
import { projectsFromLiveMatch } from './live-import';
import { toCloudMatch } from './live-cloud';
import {
  canChangeBestOf,
  changeRules,
  closeSet,
  createLiveMatch,
  livePlayAllSetsProblem,
  rulesForBestOf,
  scorePoint,
  setBreakCountdown,
  undoLast,
  viewLiveMatch,
  type LiveMatch,
} from './live-match';
import { isLiveSummary, summarizeLiveMatch } from './live-summary';
import { matchEnd, logOf, point, s, setEnd, setStart } from './match-log.testing';
import { matchShare } from './match-share';
import { currentState, playAllSetsProblem, replay, type MatchLog } from './match-state';
import { matchStats } from './match-stats';
import { packageVersion } from './package-format';
import { DEFAULT_PRESENTATION } from './presentation';
import type { InitialState, MatchEvent, MatchRules, OfficialBestOf, TeamId } from './project';
import { matchFinished, matchWinner, setsRemaining, validateInitialState } from './volleyball-rules';

const allSets = (bestOf: OfficialBestOf): MatchRules => ({ bestOf, sets: defaultSetRules(bestOf), playAllSets: true });
const plain = (bestOf: OfficialBestOf): MatchRules => ({ bestOf, sets: defaultSetRules(bestOf) });

/** Un set ganado por `team` con su último punto, y cerrado. */
const won = (setNumber: number, team: TeamId, bestOf = 3): MatchEvent[] => {
  const target = setNumber === bestOf ? 15 : 25;
  const score = team === 'A' ? s(target - 1, 10) : s(10, target - 1);
  return [setStart({ setNumber, targetPoints: target, score }), point(team), setEnd()];
};
const play = (rules: MatchRules, winners: string, initial: Partial<InitialState> = {}): MatchLog => ({
  ...logOf([...winners].flatMap((team, index) => won(index + 1, team as TeamId, Number(rules.bestOf))), initial),
  rules,
});
const codes = (log: MatchLog) => replay(log).flatMap(({ issues }) => issues.map(({ code }) => code));

describe('ganador y fin', () => {
  it('por los sets ganados, con y sin la opción', () => {
    expect(matchWinner(s(2, 0), allSets(3))).toBe('A');
    expect(matchFinished(s(2, 0), plain(3))).toBe(true);
    expect(matchFinished(s(2, 0), allSets(3))).toBe(false);
    expect(matchFinished(s(2, 1), allSets(3))).toBe(true);
    expect(matchFinished(s(1, 3), allSets(5))).toBe(false);
    expect(matchFinished(s(9, 0), { bestOf: 'friendly' })).toBe(false);
  });

  it('cuántos sets quedan, solo si se juegan todos', () => {
    expect([s(0, 0), s(2, 0), s(2, 1)].map((sets) => setsRemaining(sets, allSets(3)))).toEqual([3, 1, 0]);
    expect(setsRemaining(s(1, 0), plain(3))).toBe(0);
    expect(setsRemaining(s(1, 0), { bestOf: 'friendly' })).toBe(0);
  });

  it('sin la opción, el 2-0 al mejor de 3 termina y no hay set 3', () => {
    expect(currentState(play(plain(3), 'AA'))).toMatchObject({ finished: true, matchWinner: 'A', nextSet: null });
    expect(codes(play(plain(3), 'AAA'))).toContain('match_finished');
  });

  it('con la opción, el 2-0 tiene ganador y se ofrece el set 3', () => {
    expect(currentState(play(allSets(3), 'AA'))).toMatchObject({ finished: false, matchWinner: 'A', nextSet: 3 });
  });

  it.each([
    [3, 'AAA', 'A', s(3, 0)],
    [3, 'AAB', 'A', s(2, 1)],
    [3, 'ABB', 'B', s(1, 2)],
    [5, 'BBBAA', 'B', s(2, 3)],
    [5, 'AAAAA', 'A', s(5, 0)],
  ] as const)('al mejor de %i, %s: gana %s', (bestOf, winners, winner, setsWon) => {
    const log = play(allSets(bestOf), winners);
    expect(currentState(log)).toMatchObject({ finished: true, matchWinner: winner, setsWon, nextSet: null });
    expect(codes(log)).toEqual([]);
  });

  it('al mejor de 5, tras un 0-3 se juegan el 4 y el 5', () => {
    expect(currentState(play(allSets(5), 'BBB'))).toMatchObject({ finished: false, matchWinner: 'B', nextSet: 4 });
    expect(currentState(play(allSets(5), 'BBBA'))).toMatchObject({ finished: false, matchWinner: 'B', nextSet: 5 });
  });

  it('termina con el punto que gana el último set, sin esperar al cierre', () => {
    const log = play(allSets(3), 'AAB');
    const steps = replay(log);
    expect(steps.at(-3)!.state.finished).toBe(false);
    expect(steps.at(-2)!.state).toMatchObject({ finished: true, closed: false });
  });

  it('corregir un set cerrado quita el ganador', () => {
    const log = play(allSets(3), 'AA');
    // El set 2 pasa a ganarlo el visitante.
    const events = [...log.events.slice(0, 3), ...won(2, 'B')];
    expect(currentState({ ...log, events })).toMatchObject({ finished: false, matchWinner: null, nextSet: 3 });
  });

  it('«Fin del partido» sigue siendo solo del amistoso', () => {
    const log = play(allSets(3), 'AA');
    expect(codes({ ...log, events: [...log.events, matchEnd()] })).toEqual(['match_end_not_friendly']);
  });
});

describe('reglas', () => {
  it('se conserva entre 3 y 5 y se pierde al pasar a un amistoso', () => {
    const five = withBestOf(allSets(3), 5);
    expect(five).toMatchObject({ bestOf: 5, playAllSets: true });
    const friendly = withBestOf(five, 'friendly');
    expect(friendly).not.toHaveProperty('playAllSets');
    expect(withBestOf(friendly, 3)).not.toHaveProperty('playAllSets');
  });

  it('desactivada no deja rastro, y un amistoso no la admite', () => {
    expect(withPlayAllSets(allSets(3), false)).toEqual(plain(3));
    expect(withPlayAllSets(allSets(3), false)).not.toHaveProperty('playAllSets');
    expect(withPlayAllSets({ bestOf: 'friendly', sets: [] }, true)).not.toHaveProperty('playAllSets');
  });

  const initial = (setNumber: number, A: number, B: number): InitialState => ({
    ...logOf([]).initialState,
    setNumber,
    previousSets: { kind: 'won', won: s(A, B) },
  });

  it('el estado inicial admite el set 3 con 2-0 solo con la opción', () => {
    expect(validateInitialState(allSets(3), initial(3, 2, 0))).toEqual([]);
    expect(validateInitialState(plain(3), initial(3, 2, 0))).toEqual([
      'Con 2-0 en sets, un partido al mejor de 3 ya estaría terminado.',
    ]);
    expect(validateInitialState(allSets(5), initial(5, 4, 0))).toEqual([]);
    expect(validateInitialState(allSets(3), initial(3, 1, 0))).toHaveLength(1);
    expect(validateInitialState(allSets(3), initial(4, 3, 0))).toEqual(['El número de set debe estar entre 1 y 3.']);
  });

  it('un vídeo del set 3 con 2-0 tiene ganador y termina con ese set', () => {
    const log = { ...logOf([], initial(3, 2, 0)), rules: allSets(3) };
    expect(currentState(log)).toMatchObject({ finished: false, matchWinner: 'A', nextSet: 3 });
    expect(currentState({ ...log, events: won(3, 'B') })).toMatchObject({ finished: true, setsWon: s(2, 1) });
  });

  it('activar y quitar a mitad', () => {
    const problem = (rules: MatchRules, winners: string, enabled: boolean) =>
      playAllSetsProblem(currentState(play(rules, winners)), rules, enabled);
    expect(problem(plain(3), 'A', true)).toBeNull();
    expect(problem(plain(3), 'AA', true)).toContain('deshaz antes el final del último set');
    expect(problem(allSets(3), 'A', false)).toBeNull();
    expect(problem(allSets(3), 'AA', false)).toContain('ya tiene ganador');
    const unclosed = play(plain(3), 'AA');
    const state = currentState({ ...unclosed, events: unclosed.events.slice(0, -1) });
    expect(playAllSetsProblem(state, plain(3), true)).toBeNull();
    expect(playAllSetsProblem(state, { bestOf: 'friendly' }, true)).not.toBeNull();
  });

  it('el paquete lleva la versión 7 solo con la opción', () => {
    const version = (rules: MatchRules) => packageVersion({ rules, events: [], presentation: DEFAULT_PRESENTATION });
    expect(version(allSets(3))).toBe(7);
    expect(version(plain(5))).toBe(3);
  });
});

describe('en directo', () => {
  const start = (over: object = {}) =>
    createLiveMatch({
      teams: { A: { name: 'Ibaiondo', color: '#1d4ed8' }, B: { name: 'Ugao', color: '#b91c1c' } },
      bestOf: 3,
      playAllSets: true,
      firstServe: 'A',
      ...over,
    });
  const score = (match: LiveMatch, team: TeamId) => {
    const target = viewLiveMatch(match).nextSet === Number(match.rules.bestOf) ? 15 : 25;
    return team.repeat(target).split('').reduce((current) => scorePoint(current, team), match);
  };
  const winSets = (match: LiveMatch, winners: string) =>
    [...winners].reduce((current, team) => closeSet(score(current, team as TeamId)), match);

  it('al crearlo, solo en 3 y 5', () => {
    expect(start().rules.playAllSets).toBe(true);
    expect(start({ playAllSets: false }).rules).toEqual(plain(3));
    expect(start({ bestOf: 'friendly' }).rules).not.toHaveProperty('playAllSets');
  });

  it('tras el set que da el ganador hay descanso y siguiente set', () => {
    const match = winSets(start(), 'AA');
    expect(viewLiveMatch(match)).toMatchObject({ phase: 'between_sets', nextSet: 3, canEndMatch: false });
    expect(setBreakCountdown(match)).not.toBeNull();
    const undone = viewLiveMatch(undoLast(match));
    expect(undone).toMatchObject({ phase: 'set_won', canCloseSet: true });
  });

  it('el último set termina el partido, sin descanso, y deshacerlo lo reabre', () => {
    const match = winSets(start(), 'AAB');
    expect(viewLiveMatch(match)).toMatchObject({ phase: 'finished', nextSet: null });
    expect(setBreakCountdown(match)).toBeNull();
    expect(viewLiveMatch(undoLast(match)).phase).toBe('set_won');
    expect(matchShare(match)).toMatchObject({ setsWon: s(2, 1), draw: false });
    expect(matchStats(match).sets.map(({ winner }) => winner)).toEqual(['A', 'A', 'B']);
  });

  it('activar la opción en los ajustes, hasta que el partido termina', () => {
    const on = (match: LiveMatch) => changeRules(match, withPlayAllSets(match.rules, true));
    const plainMatch = start({ playAllSets: false });
    const toggled = on(winSets(plainMatch, 'A'));
    expect(toggled.rules.playAllSets).toBe(true);
    expect(viewLiveMatch(winSets(toggled, 'A')).nextSet).toBe(3);
    const finished = winSets(plainMatch, 'AA');
    expect(on(finished)).toBe(finished);
    expect(livePlayAllSetsProblem(finished, 3, true)).not.toBeNull();
    // Deshacer el final del set basta para poder activarla.
    expect(on(undoLast(finished)).rules.playAllSets).toBe(true);
  });

  it('quitarla, solo sin ganador', () => {
    const off = (match: LiveMatch) => changeRules(match, withPlayAllSets(match.rules, false));
    expect(off(winSets(start(), 'A')).rules).not.toHaveProperty('playAllSets');
    const decided = winSets(start(), 'AA');
    expect(off(decided)).toBe(decided);
  });

  it('un amistoso con la opción no vale', () => {
    const match = start();
    expect(changeRules(match, { bestOf: 'friendly', sets: defaultSetRules('friendly'), playAllSets: true })).toBe(match);
  });

  it('de 5 a 3 cuentan los sets jugados, no los ganados', () => {
    const five = start({ bestOf: 5 });
    expect(canChangeBestOf(winSets(five, 'AA'), 3)).toBe(true);
    expect(canChangeBestOf(winSets(five, 'ABA'), 3)).toBe(false);
    const match = winSets(five, 'AA');
    const shorter = changeRules(match, rulesForBestOf(match, match.rules, 3));
    expect(shorter.rules).toMatchObject({ bestOf: 3, playAllSets: true });
    expect(viewLiveMatch(shorter)).toMatchObject({ phase: 'between_sets', nextSet: 3 });
  });

  it('de 5 a 3 con 2-0, activándola a la vez', () => {
    const match = winSets(start({ bestOf: 5, playAllSets: false }), 'AA');
    const three = rulesForBestOf(match, match.rules, 3);
    expect(changeRules(match, three)).toBe(match);
    expect(viewLiveMatch(changeRules(match, withPlayAllSets(three, true)))).toMatchObject({ nextSet: 3 });
  });

  it('el resumen publica el ganador sin dar el partido por terminado', () => {
    const summary = summarizeLiveMatch(toCloudMatch(winSets(start(), 'AA')));
    expect(summary).toMatchObject({ playAllSets: true, phase: 'between_sets', winner: 'A' });
    expect(setsRemaining(summary.setsWon, summary)).toBe(1);
    expect(isLiveSummary(summary)).toBe(true);
    expect(isLiveSummary({ ...summary, playAllSets: 'yes' })).toBe(false);
    expect(summarizeLiveMatch(toCloudMatch(start({ playAllSets: false })))).not.toHaveProperty('playAllSets');
  });

  it('se puede importar solo el set 3 tras un 2-0', () => {
    const match = toCloudMatch(winSets(start(), 'AAB'));
    const [project] = projectsFromLiveMatch({ code: 'ABC234', match }, { kind: 'sets', setNumbers: [3] });
    expect(project!.rules.playAllSets).toBe(true);
    expect(validateInitialState(project!.rules, project!.initialState)).toEqual([]);
    expect(currentState(project!)).toMatchObject({ finished: true, matchWinner: 'A', setsWon: s(2, 1) });
    expect(replay(project!).flatMap(({ issues }) => issues)).toEqual([]);
  });
});
