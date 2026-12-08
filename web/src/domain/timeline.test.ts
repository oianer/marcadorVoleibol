import { describe, expect, it } from 'vitest';
import { createProject } from './create-project';
import { correction, point, s, setEnd, setStart } from './match-log.testing';
import type { InitialState, MatchEvent, OverlayVisibility } from './project';
import { scoreboardChanges, timelineProblems, type TimelineSource } from './timeline';

const base = createProject({ name: 'Prueba' });
const source = (
  events: MatchEvent[],
  overlay: Partial<OverlayVisibility> = {},
  initial: Partial<InitialState> = {},
): TimelineSource => ({
  ...base,
  events,
  overlay: { ...base.overlay, ...overlay },
  initialState: { ...base.initialState, ...initial },
});

/** `[milisegundo, puntos, sets, saque]` */
const changes = (project: TimelineSource) =>
  scoreboardChanges(project).map(({ fromMs, state }) => [
    fromMs,
    `${state.score.A}-${state.score.B}`,
    `${state.setsWon.A}-${state.setsWon.B}`,
    state.serving,
  ]);

describe('scoreboardChanges', () => {
  it('un punto en 18,5 s se ve desde el milisegundo 18500', () => {
    expect(changes(source([setStart({}, 2000), point('B', 18500)]))).toEqual([
      [2000, '0-0', '0-0', 'A'],
      [18500, '0-1', '0-0', 'B'],
    ]);
  });

  it('de los simultáneos se ve el último de la lista', () => {
    const events = [setStart({}, 0), point('A', 500), point('A', 500), point('B', 500)];
    expect(changes(source(events))).toEqual([
      [0, '0-0', '0-0', 'A'],
      [500, '2-1', '0-0', 'B'],
    ]);
  });

  it('el cierre de un set y el inicio del siguiente', () => {
    const events = [
      setStart({ score: s(24, 10) }, 0),
      point('A', 1000),
      setEnd(1000),
      setStart({ setNumber: 2, serving: 'B' }, 9000),
    ];
    expect(changes(source(events))).toEqual([
      [0, '24-10', '0-0', 'A'],
      [1000, '25-10', '1-0', 'A'],
      [9000, '0-0', '1-0', 'B'],
    ]);
  });

  it('desde el comienzo del vídeo se ve el estado inicial', () => {
    const initial = {
      setNumber: 3,
      previousSets: { kind: 'won', won: s(1, 1) },
      score: s(4, 2),
      serving: 'B',
    } as const;
    const events = [setStart({ setNumber: 3, score: s(4, 2) }, 5000)];
    expect(changes(source(events, { start: 'video_start' }, initial))).toEqual([
      [0, '4-2', '1-1', 'B'],
      [5000, '4-2', '1-1', 'A'],
    ]);
  });

  it('un evento en el milisegundo 0 sustituye al estado inicial', () => {
    const events = [setStart({ score: s(1, 0) }, 0)];
    expect(changes(source(events, { start: 'video_start' }))).toEqual([[0, '1-0', '0-0', 'A']]);
  });

  it('con el primer inicio de set no hay nada antes, y el segundo no cuenta', () => {
    const events = [point('A', 0), setStart({}, 130_000), setStart({}, 200_000)];
    expect(changes(source(events)).map(([fromMs]) => fromMs)).toEqual([130_000, 200_000]);
  });

  it('nada cambia desde que desaparece', () => {
    const events = [setStart({}, 0), point('A', 999), point('A', 1000), point('A', 2000)];
    expect(changes(source(events, { endMs: 1000 })).map(([fromMs]) => fromMs)).toEqual([0, 999]);
  });

  it('sin saber cuándo aparece, está vacía', () => {
    expect(changes(source([point('A', 100)]))).toEqual([]);
    expect(changes(source([setStart({}, null), point('A', 100)]))).toEqual([]);
  });
});

describe('timelineProblems', () => {
  it('ninguno si está completo, aunque haya incoherencias con las reglas', () => {
    expect(timelineProblems(source([setStart(), point('A', 5), setEnd(5)]))).toEqual([]);
  });

  it('un tiempo posterior al final del vídeo no impide generarlo', () => {
    const project = source([setStart(), point('A', 9000)]);
    const match = { ...project.match, videoDurationMs: 5000 };
    expect(timelineProblems({ ...project, match })).toEqual([]);
  });

  it.each<[string, TimelineSource, string[]]>([
    ['sin eventos', source([]), ['No hay ningún evento registrado.']],
    [
      'sin tiempos',
      source([setStart(), point('A', null), point('A', null), point('B', null)]),
      ['3 eventos no tienen tiempo.'],
    ],
    ['inicio de set sin tiempo', source([setStart({}, null)]), ['1 evento no tiene tiempo.']],
    [
      'negativo',
      source([setStart({}, -5), correction(1, 0)]),
      ['1 evento tiene un tiempo negativo.'],
    ],
    [
      'desordenados',
      source([setStart({}, 10), point('A', 5)]),
      ['1 evento tiene un tiempo anterior al del evento que le precede.'],
    ],
    [
      'sin inicio de set',
      source([point('A', 5)]),
      ['El marcador aparece con el primer inicio de set, pero no hay ninguno.'],
    ],
    [
      'nunca visible',
      source([setStart({}, 10)], { endMs: 10 }),
      ['El marcador no llega a verse: desaparece antes de aparecer.'],
    ],
  ])('%s', (_, project, expected) => {
    expect(timelineProblems(project)).toEqual(expected);
  });
});
