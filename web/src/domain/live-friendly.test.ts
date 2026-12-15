// Amistoso en directo (partido-amistoso, D2-D4): anotar, seguir e importar.
import { describe, expect, it } from 'vitest';
import { toCloudMatch } from './live-cloud';
import { overviewLiveMatch, projectFromSavedMatch, projectsFromLiveMatch } from './live-import';
import {
  canChangeBestOf,
  changeRules,
  closeSet,
  createLiveMatch,
  endMatch,
  redoLast,
  rulesForBestOf,
  scorePoint,
  setBreakCountdown,
  startNextSet,
  undoLast,
  viewLiveMatch,
  type LiveMatch,
} from './live-match';
import { isLiveSummary, summarizeLiveMatch } from './live-summary';
import { currentState } from './match-state';
import type { BestOf, TeamId } from './project';
import { validateInitialState } from './volleyball-rules';

const at = (time: string) => new Date(`2026-12-09T${time}Z`);
const start = (bestOf: BestOf = 'friendly') =>
  createLiveMatch(
    {
      teams: { A: { name: 'Peñón', color: '#1d4ed8' }, B: { name: 'Ugao', color: '#b91c1c' } },
      bestOf,
      firstServe: 'A',
    },
    at('18:00:00.000'),
  );
const play = (match: LiveMatch, teams: string) =>
  [...teams].reduce((current, team) => scorePoint(current, team as TeamId), match);
const view = viewLiveMatch;
/** Cierra el set en juego con esos puntos y empieza el siguiente. */
const cut = (match: LiveMatch, teams: string) => startNextSet(closeSet(play(match, teams)), 'A');

describe('cerrar un set de un amistoso', () => {
  it('con cualquier marcador salvo 0-0', () => {
    const match = start();
    expect(view(match).canCloseSet).toBe(false);
    expect(closeSet(match)).toBe(match);
    const cutAt = closeSet(play(match, 'AAB'));
    expect(view(cutAt)).toMatchObject({ phase: 'between_sets', nextSet: 2, canEndMatch: true });
    expect(view(cutAt).results).toEqual([{ score: { A: 2, B: 1 }, winner: 'A' }]);
  });

  it('empatado: sin ganador y el siguiente es el set 2', () => {
    const tied = closeSet(play(start(), 'ABAB'));
    expect(view(tied).results).toEqual([{ score: { A: 2, B: 2 }, winner: null }]);
    expect(view(tied).state.setsWon).toEqual({ A: 0, B: 0 });
    expect(view(tied).nextSet).toBe(2);
    expect(setBreakCountdown(tied)).not.toBeNull();
  });

  it('al mejor de 5 solo el set ganado', () => {
    const match = play(start(5), 'AAB');
    expect(view(match).canCloseSet).toBe(false);
    expect(closeSet(match)).toBe(match);
  });
});

describe('terminar un amistoso', () => {
  const twoSets = () => closeSet(play(cut(start(), 'AAB'), 'BBA'));

  it('entre sets, en empate', () => {
    const ended = endMatch(twoSets(), at('19:00:00.000'));
    expect(ended.events.at(-1)).toMatchObject({ type: 'match_end', videoTimeMs: null });
    expect(view(ended)).toMatchObject({ phase: 'finished', nextSet: null, canEndMatch: false });
    expect(view(ended).state).toMatchObject({ finished: true, matchWinner: null, setsWon: { A: 1, B: 1 } });
    expect(setBreakCountdown(ended)).toBeNull();
    // Ni puntos ni sets.
    expect(scorePoint(ended, 'A')).toBe(ended);
    expect(startNextSet(ended, 'A')).toBe(ended);
  });

  it('gana quien tiene más sets', () => {
    const ended = endMatch(closeSet(play(cut(start(), 'AAB'), 'A')));
    expect(view(ended).state.matchWinner).toBe('A');
  });

  it('no con un set en juego ni al mejor de 5', () => {
    const playing = play(start(), 'A');
    expect(endMatch(playing)).toBe(playing);
    const five = closeSet(play(start(5), 'A'.repeat(25)));
    expect(view(five).canEndMatch).toBe(false);
    expect(endMatch(five)).toBe(five);
  });

  it('deshacer quita el fin y vuelve al descanso; rehacer lo devuelve', () => {
    const ended = endMatch(twoSets());
    const undone = undoLast(ended);
    expect(view(undone)).toMatchObject({ phase: 'between_sets', nextSet: 3 });
    expect(view(redoLast(undone)).phase).toBe('finished');
    expect(view(play(undone, 'A')).state.set?.setNumber).toBe(3);
  });
});

describe('formato', () => {
  it('a un amistoso siempre se puede pasar y su regla es una', () => {
    const five = closeSet(play(start(5), 'A'.repeat(25)));
    expect(canChangeBestOf(five, 'friendly')).toBe(true);
    const rules = rulesForBestOf(five, five.rules, 'friendly');
    expect(rules).toEqual({ bestOf: 'friendly', sets: [{ targetPoints: 25, minLead: 2, maxTimeouts: 2 }] });
    const changed = changeRules(five, rules);
    expect(changed).toMatchObject({ bestOf: 'friendly', rules });
    expect(view(changed).canEndMatch).toBe(true);
  });

  it('de un amistoso a otro formato, solo si lo anotado sigue valiendo', () => {
    const won = closeSet(play(start(), 'A'.repeat(25)));
    expect(canChangeBestOf(won, 5)).toBe(true);
    expect(canChangeBestOf(closeSet(play(start(), 'AB')), 5)).toBe(false);
    expect(canChangeBestOf(endMatch(won), 5)).toBe(false);
  });
});

describe('seguir un amistoso', () => {
  it('el resumen lleva el formato, el set empatado y el empate', () => {
    const ended = endMatch(closeSet(play(cut(start(), 'AAB'), 'BBA')));
    const summary = summarizeLiveMatch(toCloudMatch(ended));
    expect(summary).toMatchObject({
      bestOf: 'friendly',
      phase: 'finished',
      winner: null,
      setsWon: { A: 1, B: 1 },
      sets: [
        { score: { A: 2, B: 1 }, winner: 'A' },
        { score: { A: 1, B: 2 }, winner: 'B' },
      ],
    });
    expect(isLiveSummary(summary)).toBe(true);
    const tied = summarizeLiveMatch(toCloudMatch(closeSet(play(start(), 'AB'))));
    expect(tied.sets).toEqual([{ score: { A: 1, B: 1 }, winner: null }]);
    expect(isLiveSummary(tied)).toBe(true);
  });
});

describe('importar un amistoso', () => {
  // Terminado 2-2 con un set cortado 18-15.
  const match = () => {
    let current = cut(start(), 'A'.repeat(18) + 'B'.repeat(15));
    current = cut(current, 'B'.repeat(25));
    current = cut(current, 'AB');
    current = cut(current, 'A'.repeat(25));
    return endMatch(closeSet(play(current, 'B'.repeat(25))));
  };

  it('el partido entero queda como amistoso, con el set cortado y terminado en empate', () => {
    const record = { code: 'ABC234', match: toCloudMatch(match()) };
    const [project] = projectsFromLiveMatch(record, { kind: 'match' });
    expect(project!.rules.bestOf).toBe('friendly');
    const state = currentState(project!);
    expect(state).toMatchObject({ finished: true, matchWinner: null, setsWon: { A: 2, B: 2 } });
    expect([...state.resultsBefore, state.setResult][0]).toEqual({ score: { A: 18, B: 15 }, winner: 'A' });
    expect(overviewLiveMatch(record)).toMatchObject({ inProgress: false, setsWon: { A: 2, B: 2 } });
    expect(currentState(projectFromSavedMatch(match())).finished).toBe(true);
  });

  it('un set cerrado en empate se distingue del que sigue en juego', () => {
    const tied = closeSet(play(start(), 'AB'));
    const { sets } = overviewLiveMatch({ code: 'ABC234', match: toCloudMatch(tied) });
    expect(sets).toEqual([{ setNumber: 1, score: { A: 1, B: 1 }, winner: null, closed: true }]);
  });

  it('un set suelto, tras uno empatado, tiene un estado inicial válido', () => {
    const record = { code: 'ABC234', match: toCloudMatch(match()) };
    const [fourth] = projectsFromLiveMatch(record, { kind: 'sets', setNumbers: [4] });
    expect(fourth!.initialState).toMatchObject({ setNumber: 4 });
    expect(validateInitialState(fourth!.rules, fourth!.initialState)).toEqual([]);
    expect(currentState(fourth!).setsWon).toEqual({ A: 2, B: 1 });
  });
});
