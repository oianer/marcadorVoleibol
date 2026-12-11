import { describe, expect, it } from 'vitest';
import {
  addTimeout,
  changeRules,
  closeSet,
  createLiveMatch,
  scorePoint,
  startNextSet,
  type LiveMatch,
} from './live-match';
import { isLiveSummary, summarizeLiveMatch } from './live-summary';
import type { TeamId } from './project';

const create = () =>
  createLiveMatch(
    {
      teams: { A: { name: 'Peñón', color: '#1d4ed8' }, B: { name: 'Ugao', color: '#b91c1c' } },
      bestOf: 5,
      firstServe: 'A',
    },
    new Date('2026-12-09T18:00:00Z'),
  );
const play = (match: LiveMatch, teams: string, now?: Date) =>
  [...teams].reduce((current, team) => scorePoint(current, team as TeamId, now), match);

describe('resumen público', () => {
  it('set 2 a 14-12, sets 1-0, un tiempo muerto del local y saca el local', () => {
    let match = closeSet(play(create(), 'A'.repeat(24) + 'B'.repeat(23) + 'A'));
    match = startNextSet(match, 'B');
    match = play(match, 'AB'.repeat(12) + 'AA');
    match = addTimeout(match, 'A', new Date('2026-12-09T18:50:00.250Z'));

    expect(summarizeLiveMatch(match)).toEqual({
      teams: { A: { name: 'Peñón', color: '#1d4ed8' }, B: { name: 'Ugao', color: '#b91c1c' } },
      bestOf: 5,
      phase: 'playing',
      setNumber: 2,
      score: { A: 14, B: 12 },
      setsWon: { A: 1, B: 0 },
      sets: [{ score: { A: 25, B: 23 }, winner: 'A' }],
      timeouts: { A: 1, B: 0 },
      maxTimeouts: 2,
      serving: 'A',
      winner: null,
      updatedAt: '2026-12-09T18:50:00.250Z',
    });
  });

  it('lleva los tiempos muertos permitidos en el set', () => {
    const match = create();
    const sets = match.rules.sets.map((set) => ({ ...set, maxTimeouts: 3 }));
    expect(summarizeLiveMatch(changeRules(match, { bestOf: 5, sets })).maxTimeouts).toBe(3);
  });

  it('acepta un resumen guardado antes, sin los tiempos muertos permitidos', () => {
    const older: Record<string, unknown> = { ...summarizeLiveMatch(create()) };
    delete older.maxTimeouts;
    expect(isLiveSummary(older)).toBe(true);
    expect(isLiveSummary({ ...older, maxTimeouts: 'dos' })).toBe(false);
  });

  it('al empezar', () => {
    expect(summarizeLiveMatch(create())).toMatchObject({
      phase: 'playing',
      setNumber: 1,
      score: { A: 0, B: 0 },
      sets: [],
      updatedAt: '2026-12-09T18:00:00.000Z',
    });
  });

  it('no contiene más datos que los publicables', () => {
    // Datos que podrían colarse si el registro creciera: deben quedar fuera.
    const match = {
      ...create(),
      teams: {
        A: { name: 'Peñón', color: '#1d4ed8', players: [{ number: 7, name: 'Ane' }], logo: 'png' },
        B: { name: 'Ugao', color: '#b91c1c' },
      },
      deviceId: 'móvil-de-quien-anota',
      secret: 'k',
    } as LiveMatch;
    const summary = summarizeLiveMatch(match);

    expect(Object.keys(summary).sort()).toEqual([
      'bestOf', 'maxTimeouts', 'phase', 'score', 'serving', 'setNumber', 'sets', 'setsWon', 'teams',
      'timeouts', 'updatedAt', 'winner',
    ]);
    expect(Object.keys(summary.teams.A).sort()).toEqual(['color', 'name']);
    const text = JSON.stringify(summary);
    for (const hidden of ['Ane', 'players', 'logo', 'png', 'deviceId', 'móvil', 'secret', 'sent']) {
      expect(text).not.toContain(hidden);
    }
    // Ni la cronología: va en el registro completo, no en el resumen.
    expect(text).not.toContain('recordedAt');
  });
});

describe('comprobar un resumen recibido por la red', () => {
  const summary = () => summarizeLiveMatch(play(create(), 'AB'));

  it('acepta el que calcula el propio dominio, también tras pasar por JSON', () => {
    expect(isLiveSummary(JSON.parse(JSON.stringify(summary())))).toBe(true);
  });

  it.each([
    ['sin equipos', { teams: undefined }],
    ['con un marcador roto', { score: { A: 'uno', B: 2 } }],
    ['con un fase desconocida', { phase: 'jugando' }],
    ['con el saque de otro', { serving: 'C' }],
    ['sin hora', { updatedAt: undefined }],
    ['con un set sin ganador', { sets: [{ score: { A: 25, B: 1 } }] }],
  ])('rechaza uno %s', (_, change) => {
    expect(isLiveSummary({ ...summary(), ...change })).toBe(false);
  });

  it('rechaza lo que no es un objeto', () => {
    expect(isLiveSummary(null)).toBe(false);
    expect(isLiveSummary('hola')).toBe(false);
  });
});
