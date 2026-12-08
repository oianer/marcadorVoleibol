import { describe, expect, it } from 'vitest';
import { createProject } from './create-project';
import { correction, point, s, serve, setEnd, setStart, timeout } from './match-log.testing';
import type { InitialState, MatchEvent, OverlayVisibility } from './project';
import {
  scoreboardChanges,
  scoreboardPreview,
  timelineProblems,
  type TimelineSource,
} from './timeline';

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

describe('letrero de tiempo muerto', () => {
  /** `[milisegundo, equipo del letrero, tiempos pedidos]` */
  const notices = (...args: Parameters<typeof source>) =>
    scoreboardChanges(source(...args)).map(({ fromMs, state }) => [
      fromMs,
      state.timeoutNotice,
      `${state.timeouts.A}-${state.timeouts.B}`,
    ]);
  const start = setStart({ score: s(24, 10) }, 0);
  const ten = 10_000;

  it('dura 30 s y después quedan las marcas', () => {
    const expected = [[0, null, '0-0'], [ten, 'A', '1-0'], [40_000, null, '1-0']];
    expect(notices([start, timeout('A', ten)])).toEqual(expected);
    const later = point('B', 55_000);
    expect(notices([start, timeout('A', ten), later])).toEqual([...expected, [55_000, null, '1-0']]);
  });

  it('termina con un punto', () => {
    expect(notices([start, timeout('A', ten), point('B', 20_000)])).toEqual([
      [0, null, '0-0'],
      [ten, 'A', '1-0'],
      [20_000, null, '1-0'],
    ]);
  });

  it('termina con el inicio o el final de un set', () => {
    const next = setStart({ setNumber: 2 }, 20_000);
    expect(notices([start, timeout('A', ten), next]).at(-1)).toEqual([20_000, null, '0-0']);
    const won = { ...correction(25, 10), videoTimeMs: 15_000 };
    expect(notices([start, timeout('A', ten), won, setEnd(20_000)]).slice(-2)).toEqual([
      [15_000, 'A', '1-0'],
      [20_000, null, '1-0'],
    ]);
  });

  it('sigue con un cambio de saque, una corrección o un final de set sin efecto', () => {
    const events = [
      { ...serve('B'), videoTimeMs: 20_000 },
      { ...correction(3, 3), videoTimeMs: 25_000 },
      setEnd(30_000),
    ];
    expect(notices([start, timeout('A', ten), ...events]).slice(2)).toEqual([
      [20_000, 'A', '1-0'],
      [25_000, 'A', '1-0'],
      [30_000, 'A', '1-0'],
      [40_000, null, '1-0'],
    ]);
  });

  it('con dos seguidos, el segundo sustituye al primero y dura sus 30 s', () => {
    expect(notices([start, timeout('A', ten), timeout('B', 30_000)]).slice(1)).toEqual([
      [ten, 'A', '1-0'],
      [30_000, 'B', '1-1'],
      [60_000, null, '1-1'],
    ]);
  });

  it('uno de más no lo muestra ni lo prolonga', () => {
    const once = setStart({ maxTimeouts: 1 }, 0);
    expect(notices([once, timeout('A', ten), timeout('A', 20_000), timeout('A', 50_000)])).toEqual([
      [0, null, '0-0'],
      [ten, 'A', '1-0'],
      [20_000, 'A', '1-0'],
      [40_000, null, '1-0'],
      [50_000, null, '1-0'],
    ]);
  });

  it('un evento en el instante en que termina no lo repite', () => {
    const at40 = { ...serve('B'), videoTimeMs: 40_000 };
    expect(notices([start, timeout('A', ten), at40]).slice(1)).toEqual([
      [ten, 'A', '1-0'],
      [40_000, null, '1-0'],
    ]);
  });

  it('con un punto simultáneo, depende del orden de la lista', () => {
    expect(notices([start, timeout('A', ten), point('B', ten)]).slice(1)).toEqual([[ten, null, '1-0']]);
    expect(notices([start, point('B', ten), timeout('A', ten)])[1]).toEqual([ten, 'A', '1-0']);
  });

  it('no pasa del final del marcador', () => {
    const events = [start, timeout('A', ten)];
    expect(notices(events, { endMs: 40_000 })).toEqual([[0, null, '0-0'], [ten, 'A', '1-0']]);
    expect(notices(events, { endMs: 40_001 }).at(-1)).toEqual([40_000, null, '1-0']);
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

describe('scoreboardPreview', () => {
  const at = (project: TimelineSource, timeMs: number) => {
    const state = scoreboardPreview(project)(timeMs);
    return state && `${state.score.A}-${state.score.B}`;
  };

  it('cambia en el instante del punto y vuelve atrás', () => {
    const project = source([setStart({}, 2000), point('A', 750_000)]);
    expect(at(project, 749_999)).toBe('0-0');
    expect(at(project, 750_000)).toBe('1-0');
    expect(at(project, 3000)).toBe('0-0');
  });

  it('respeta cuándo aparece y desaparece', () => {
    const project = source([setStart({}, 2000)], { endMs: 9000 });
    expect(at(project, 1999)).toBeNull();
    expect(at(project, 8999)).toBe('0-0');
    expect(at(project, 9000)).toBeNull();
  });

  it('un evento sin tiempo se nota a partir del siguiente que lo tiene', () => {
    const project = source([setStart({}, 0), point('A', null), point('B', 5000)]);
    expect(at(project, 4999)).toBe('0-0');
    expect(at(project, 5000)).toBe('1-1');
  });

  it('sin el tiempo del inicio de set, o sin eventos, se ve desde el principio', () => {
    expect(at(source([setStart({}, null), point('A', 5000)]), 0)).toBe('0-0');
    expect(at(source([setStart({}, null), point('A', 5000)]), 5000)).toBe('1-0');
    expect(at(source([]), 0)).toBe('0-0');
  });

  it('muestra el letrero del tiempo muerto mientras dura', () => {
    const preview = scoreboardPreview(source([setStart({}, 0), timeout('B', 1000)]));
    expect(preview(1000)?.timeoutNotice).toBe('B');
    expect(preview(31_000)?.timeoutNotice).toBeNull();
  });
});
