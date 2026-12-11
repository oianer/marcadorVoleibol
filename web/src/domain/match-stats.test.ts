import { describe, expect, it } from 'vitest';
import {
  addTimeout,
  changeRules,
  closeSet,
  correctServe,
  createLiveMatch,
  scorePoint,
  startNextSet,
  undoLast,
  viewLiveMatch,
  type LiveMatch,
} from './live-match';
import { withBestOf } from './create-project';
import { formatDuration, formatStartDate, formatStartTime, matchStats, type StatsColumn } from './match-stats';
import type { TeamId } from './project';

/** Hora a tantos segundos de las 11:00:00. */
const at = (seconds: number) => new Date(Date.UTC(2026, 11, 11, 11, 0, 0) + seconds * 1000);

const start = (bestOf: 3 | 5 = 5) =>
  createLiveMatch(
    {
      teams: { A: { name: 'Peñón', color: '#1d4ed8' }, B: { name: 'Ugao', color: '#b91c1c' } },
      bestOf,
      firstServe: 'A',
    },
    at(0),
  );

/** Un punto por letra, uno cada `step` segundos a partir de `from`. */
const play = (match: LiveMatch, teams: string, from: number, step = 30) =>
  [...teams].reduce((current, team, i) => scorePoint(current, team as TeamId, at(from + i * step)), match);

/** El que gana hace `points` y el otro dos menos, alternando. */
const rally = (winner: TeamId, points = 25) => {
  const other = winner === 'A' ? 'B' : 'A';
  return (winner + other).repeat(points - 2) + winner + winner;
};

const columnsOf = (match: LiveMatch, set = 0) => matchStats(match).sets[set]!.columns;
const row = (columns: readonly StatsColumn[], team: TeamId) =>
  columns.map((column) => (column.kind === 'point' && column.team === team ? column.score : ''));

describe('partido de tres sets', () => {
  // Set 1: 25-23 para A con dos tiempos muertos; set 2: 23-25; set 3: 25-23.
  let match = start();
  match = play(match, rally('A').slice(0, 25), 80);
  match = addTimeout(match, 'B', at(900));
  match = play(match, rally('A').slice(25), 960, 10);
  match = closeSet(match, at(1606));
  match = play(match, rally('B'), 1800, 20);
  match = closeSet(match, at(2800));
  match = play(match, rally('A'), 3000, 20);
  match = closeSet(match, at(4000));
  const stats = matchStats(match);

  it('empieza con el primer punto y dura hasta el cierre del último set', () => {
    expect(stats.startedAt).toBe(at(80).toISOString());
    expect(stats.durationMs).toBe((4000 - 80) * 1000);
    expect(formatDuration(stats.durationMs!)).toBe('1:05:20');
  });

  it('da de cada set su número, resultado, ganador y duración sin el descanso', () => {
    expect(stats.sets.map(({ number, score, winner }) => ({ number, score, winner }))).toEqual([
      { number: 1, score: { A: 25, B: 23 }, winner: 'A' },
      { number: 2, score: { A: 23, B: 25 }, winner: 'B' },
      { number: 3, score: { A: 25, B: 23 }, winner: 'A' },
    ]);
    expect(stats.sets.map((set) => formatDuration(set.durationMs!))).toEqual(['25:26', '16:40', '16:40']);
  });

  it('pone una columna por punto y otra por tiempo muerto, en orden', () => {
    const columns = stats.sets[0]!.columns;
    expect(columns).toHaveLength(49);
    expect(columns[25]).toEqual({ kind: 'timeout', team: 'B', number: 1 });
    expect(columns[24]).toMatchObject({ kind: 'point', team: 'A', score: 13 });
    expect(columns[26]).toMatchObject({ kind: 'point', team: 'B', score: 13 });
  });
});

describe('cronología', () => {
  it('cada punto lleva el tanteo de quien lo gana: las rachas se ven seguidas', () => {
    const columns = columnsOf(play(start(), 'AAAAABBBB', 0));
    expect(row(columns, 'A')).toEqual([1, 2, 3, 4, 5, '', '', '', '']);
    expect(row(columns, 'B')).toEqual(['', '', '', '', '', 1, 2, 3, 4]);
  });

  it('numera los tiempos muertos de cada equipo, también uno de más ya confirmado', () => {
    let match = play(start(), 'AB', 0);
    match = addTimeout(match, 'B', at(100));
    match = addTimeout(match, 'A', at(200));
    match = addTimeout(match, 'B', at(300));
    match = addTimeout(match, 'B', at(400));
    expect(columnsOf(match).slice(2)).toEqual([
      { kind: 'timeout', team: 'B', number: 1 },
      { kind: 'timeout', team: 'A', number: 1 },
      { kind: 'timeout', team: 'B', number: 2 },
      { kind: 'timeout', team: 'B', number: 3 },
    ]);
  });

  it('un cambio de saque no es columna y lo deshecho no cuenta', () => {
    let match = correctServe(play(start(), 'A', 0), 'B', at(10));
    match = undoLast(play(match, 'BB', 20), at(90));
    expect(columnsOf(match)).toEqual([
      { kind: 'point', team: 'A', score: 1 },
      { kind: 'point', team: 'B', score: 1 },
    ]);
  });

  it('al bajar la meta manteniendo lo anotado, siguen los puntos y se añade la corrección', () => {
    const played = play(start(), 'A'.repeat(18) + 'B'.repeat(10), 0);
    const { sets } = withBestOf(played.rules, 5);
    const rules = { bestOf: 5 as const, sets: sets.map((set) => ({ ...set, targetPoints: 15 })) };
    const match = changeRules(played, rules, 'keep', at(2000));
    const columns = columnsOf(match);
    expect(columns).toHaveLength(29);
    expect(columns[17]).toEqual({ kind: 'point', team: 'A', score: 18 });
    expect(columns.at(-1)).toEqual({ kind: 'correction', score: { A: 18, B: 10 } });
    expect(matchStats(match).sets[0]).toMatchObject({ score: { A: 18, B: 10 }, winner: 'A' });
  });

  it('el quinto set acaba a 15', () => {
    let match = start();
    for (const [i, winner] of (['A', 'B', 'A', 'B'] as const).entries()) {
      match = closeSet(play(match, rally(winner), i * 2000), at(i * 2000 + 1500));
    }
    match = startNextSet(match, 'B', at(8000));
    match = closeSet(play(match, rally('B', 15), 8100, 10), at(8500));
    const fifth = matchStats(match).sets[4]!;
    expect(viewLiveMatch(match).phase).toBe('finished');
    expect(fifth).toMatchObject({ number: 5, score: { A: 13, B: 15 }, winner: 'B' });
    expect(fifth.durationMs).toBe(400_000);
    expect(fifth.columns).toHaveLength(28);
  });
});

describe('partido a medias', () => {
  it('sin `set_end`, un set ganado dura hasta el punto que lo gana', () => {
    const match = play(start(), rally('A'), 0, 10);
    expect(matchStats(match).sets[0]).toMatchObject({ winner: 'A', durationMs: 470_000 });
  });

  it('un set sin ganar dura hasta lo último anotado', () => {
    let match = closeSet(play(start(), rally('A'), 0, 10), at(500));
    match = play(match, 'AB', 700);
    match = addTimeout(match, 'A', at(760));
    const stats = matchStats(match);
    expect(stats.sets[1]).toMatchObject({ winner: null, score: { A: 1, B: 1 }, durationMs: 60_000 });
    expect(stats.durationMs).toBe(760_000);
  });

  it('un set empezado sin puntos no tiene duración ni alarga el partido', () => {
    let match = closeSet(play(start(), rally('A'), 0, 10), at(500));
    match = startNextSet(match, 'B', at(900));
    const stats = matchStats(match);
    expect(stats.sets[1]).toEqual({
      number: 2,
      score: { A: 0, B: 0 },
      winner: null,
      durationMs: null,
      columns: [],
    });
    expect(stats.durationMs).toBe(500_000);
  });

  it('sin ningún punto no hay hora de inicio ni duración', () => {
    const stats = matchStats(start());
    expect(stats.startedAt).toBeNull();
    expect(stats.durationMs).toBeNull();
  });
});

describe('formatDuration', () => {
  it('usa `mm:ss` y añade las horas desde una', () => {
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(1_526_900)).toBe('25:26');
    expect(formatDuration(3_599_999)).toBe('59:59');
    expect(formatDuration(3_600_000)).toBe('1:00:00');
    expect(formatDuration(7_384_000)).toBe('2:03:04');
  });
});

describe('fecha y hora de inicio', () => {
  // Se construye con la hora local para que la prueba no dependa de la zona horaria.
  const local = new Date(2026, 11, 1, 9, 5, 40).toISOString();

  it('la fecha lleva día y mes con dos cifras', () => {
    expect(formatStartDate(local)).toBe('01/12/2026');
  });

  it('la hora no lleva segundos', () => {
    expect(formatStartTime(local)).toBe('09:05');
  });
});
