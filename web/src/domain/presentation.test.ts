import { describe, expect, it } from 'vitest';
import { createProject } from './create-project';
import { presentationSample } from './presentation.testing';
import {
  coverOver,
  coverOverProblem,
  DEFAULT_PRESENTATION,
  NEW_PROJECT_PRESENTATION,
  playerProblems,
  presentationWarnings,
  screenDurationProblem,
  shownScreens,
} from './presentation';
import type { CoverDesign } from './project';
import type { Player, Presentation, Project } from './project';

const player = (number: number): Player => ({ number, name: '', libero: false, captain: false });

function withScreens(presentation: Partial<Presentation>, project = presentationSample()): Project {
  return { ...project, presentation: { ...project.presentation, ...presentation } };
}

describe('jugadoras', () => {
  it.each([
    ['ninguna', []],
    ['14, del 0 al 99', [0, 99, ...Array.from({ length: 12 }, (_, index) => index + 1)]],
  ])('válidas: %s', (_, numbers) => {
    expect(playerProblems(numbers.map(player))).toEqual([]);
  });

  it.each([
    [[7, 3, 7], 'El dorsal 7 está repetido: cada deportista necesita uno distinto.'],
    [[7, 3, 7, 3, 3], 'Los dorsales 7, 3 están repetidos: cada deportista necesita uno distinto.'],
    [[100], 'Los dorsales van del 0 al 99.'],
    [[-1], 'Los dorsales van del 0 al 99.'],
    [[2.5], 'Los dorsales van del 0 al 99.'],
    [Array.from({ length: 15 }, (_, index) => index), 'Como mucho, 14 personas por equipo.'],
  ])('rechaza %j', (numbers, problem) => {
    expect(playerProblems(numbers.map(player))).toEqual([problem]);
  });
});

it.each([
  [3000, null],
  [30_000, null],
  [2999, 'Cada pantalla dura de 3 a 30 segundos.'],
  [30_001, 'Cada pantalla dura de 3 a 30 segundos.'],
  [4500.5, 'Cada pantalla dura de 3 a 30 segundos.'],
])('duración %i', (duration, problem) => {
  expect(screenDurationProblem(duration)).toBe(problem);
});

describe('pantallas', () => {
  it('proyecto nuevo: portada activada y alineación no, con 8 y 10 segundos', () => {
    const { presentation } = createProject({ name: 'Nuevo' });
    expect(presentation).toEqual(NEW_PROJECT_PRESENTATION);
    expect(presentation).toEqual({
      cover: { enabled: true, durationMs: 8000 },
      lineup: { enabled: false, durationMs: 10_000 },
    });
    expect(shownScreens({ ...presentationSample(), presentation })).toEqual([
      { kind: 'cover', durationMs: 8000 },
    ]);
  });

  it('lo que se asume al leer un proyecto sin este dato sigue sin presentación', () => {
    expect(DEFAULT_PRESENTATION).toEqual({
      cover: { enabled: false, durationMs: 8000 },
      lineup: { enabled: false, durationMs: 10_000 },
    });
    const { presentation } = createProject({ name: 'Nuevo' });
    expect(shownScreens({ ...presentationSample(), presentation: DEFAULT_PRESENTATION })).toEqual([]);
    expect(presentation).not.toEqual(DEFAULT_PRESENTATION);
  });

  it('por defecto, las dos suman 18 segundos y la portada va primero', () => {
    const on = { enabled: true };
    const project = withScreens({
      cover: { ...DEFAULT_PRESENTATION.cover, ...on },
      lineup: { ...DEFAULT_PRESENTATION.lineup, ...on },
    });
    const screens = shownScreens(project);
    expect(screens.map(({ kind }) => kind)).toEqual(['cover', 'lineup']);
    expect(screens.reduce((sum, { durationMs }) => sum + durationMs, 0)).toBe(18_000);
  });

  it('solo la alineación', () => {
    const project = withScreens({ cover: { enabled: false, durationMs: 8000 } });
    expect(shownScreens(project)).toEqual([{ kind: 'lineup', durationMs: 4000 }]);
    expect(presentationWarnings(project)).toEqual([]);
  });

  it('alineación sin jugadoras: se avisa y no se incluye', () => {
    const base = presentationSample();
    const teams = { A: { ...base.teams.A, players: [] }, B: { ...base.teams.B, players: [] } };
    const project = { ...base, teams };
    expect(shownScreens(project)).toEqual([{ kind: 'cover', durationMs: 3000 }]);
    expect(presentationWarnings(project)).toEqual([
      'La alineación está activada, pero ningún equipo la ha rellenado: no se incluirá en el vídeo.',
    ]);
    const off = withScreens({ lineup: { enabled: false, durationMs: 4000 } }, project);
    expect(presentationWarnings(off)).toEqual([]);
  });

  it('con jugadoras en un solo equipo, se incluye', () => {
    const base = presentationSample();
    const project = { ...base, teams: { ...base.teams, A: { ...base.teams.A, players: [] } } };
    expect(shownScreens(project).map(({ kind }) => kind)).toEqual(['cover', 'lineup']);
  });
});

describe('portada encima del vídeo', () => {
  const design = (startMs: number | null): CoverDesign => ({
    template: 'classic',
    placement: startMs === null ? { kind: 'before' } : { kind: 'over', startMs },
    background: { kind: 'transparent' },
    veil: { color: '#000000', opacity: 0 },
    elements: [],
    images: {},
  });
  const withCover = (startMs: number | null, enabled = true) =>
    withScreens({
      cover: { enabled, durationMs: 8000, design: design(startMs) },
      lineup: { enabled: true, durationMs: 10_000 },
    });

  it('no va antes de la grabación: el vídeo empieza por la alineación', () => {
    expect(shownScreens(withCover(10_000))).toEqual([{ kind: 'lineup', durationMs: 10_000 }]);
    expect(shownScreens(withCover(null)).map(({ kind }) => kind)).toEqual(['cover', 'lineup']);
  });

  it('se ve desde el momento indicado durante lo que dura', () => {
    expect(coverOver(withCover(40_000))).toEqual({ fromMs: 40_000, toMs: 48_000 });
    expect(coverOver(withCover(null))).toBeNull();
    expect(coverOver(withCover(0, false))).toBeNull();
    expect(coverOver(presentationSample())).toBeNull();
  });

  it('no se permite si pasa del final de la grabación', () => {
    expect(coverOverProblem(withCover(40_000), 48_000)).toBeNull();
    expect(coverOverProblem(withCover(40_000), 47_999)).toBe(
      'La portada encima del vídeo termina en 00:48.000, después del final de la grabación (00:47.999): adelanta su inicio o acórtala.',
    );
    expect(coverOverProblem(withCover(null), 1000)).toBeNull();
  });
});
