import { describe, expect, it } from 'vitest';
import { createProject } from './create-project';
import { activeDesign } from './designs';
import type { Project, SponsorPiece, SponsorPosition } from './project';
import { createSponsorPiece } from './sponsor-pieces';
import { pieceBox, scoreboardBox, sponsorWarnings } from './sponsor-warnings';
import { sampleSponsor } from './sponsor.testing';

const measure = (text: string) => text.length * 0.5;
const HD = { width: 1920, height: 1080 };
const MINUTES = 60_000;
const TOP_LEFT: SponsorPosition = { anchor: 'top-left', offsetX: 2, offsetY: 4 };

/** El partido con el marcador arriba a la izquierda, de 2 a 55 segundos. */
function projectWith(...pieces: SponsorPiece[]): Project {
  const project = createProject({ name: 'Final' });
  return {
    ...project,
    initialState: {
      ...project.initialState,
      setNumber: 2,
      previousSets: { kind: 'results', results: [{ A: 20, B: 25 }] },
    },
    events: [
      {
        id: 'inicio',
        type: 'set_start',
        videoTimeMs: 2000,
        recordedAt: project.createdAt,
        payload: {
          setNumber: 2,
          score: { A: 0, B: 0 },
          serving: 'A',
          timeouts: { A: 0, B: 0 },
          targetPoints: 25,
          minLead: 2,
          maxTimeouts: 2,
        },
      },
    ],
    overlay: { start: 'first_set_start', endMs: 55_000 },
    designs: project.designs.map((design) => ({ ...design, position: TOP_LEFT })),
    sponsors: ['a', 'b'].map((id) => sampleSponsor(id)),
    sponsorPieces: pieces,
  };
}

const warnings = (project: Project, durationMs = 20 * MINUTES, video = HD) =>
  sponsorWarnings(project, durationMs, video, measure);

const fixed = createSponsorPiece('fixed', ['a'], 'fijo');
const ticker = createSponsorPiece('ticker', ['a', 'b'], 'barra');

describe('con el marcador', () => {
  it('avisa si el logo está en su esquina', () => {
    expect(warnings(projectWith({ ...fixed, position: TOP_LEFT }))).toEqual([
      { pieceId: 'fijo', other: 'scoreboard', message: 'Se solapa con el marcador' },
    ]);
  });

  it('no avisa en otra esquina', () => {
    expect(warnings(projectWith(fixed))).toEqual([]);
  });

  it('no avisa si el marcador ya no se ve', () => {
    const window = { kind: 'range', fromMs: 55_000, toMs: 2 * MINUTES } as const;
    expect(warnings(projectWith({ ...fixed, position: TOP_LEFT, window }))).toEqual([]);
    const before = { ...window, fromMs: 54_000 };
    expect(warnings(projectWith({ ...fixed, position: TOP_LEFT, window: before }))).toHaveLength(1);
  });

  it('avisa con la barra arriba, también en vertical', () => {
    const project = projectWith({ ...ticker, edge: 'top' });
    expect(warnings(project)).toHaveLength(1);
    expect(warnings(project, 20 * MINUTES, { width: 1080, height: 1920 })).toHaveLength(1);
  });

  it('la caja del marcador cuenta cómo crece con los sets', () => {
    const project = projectWith(fixed);
    const design = activeDesign(project);
    const visible = { ...design.visible, previousSets: true };
    const designs = project.designs.map((one) => (one.id === design.id ? { ...one, visible } : one));
    const plain = scoreboardBox(project, HD, measure);
    const grown = scoreboardBox({ ...project, designs }, HD, measure);
    expect(grown.width * grown.height).toBeGreaterThan(plain.width * plain.height);
  });

  it('vale para un proyecto sin eventos', () => {
    const project = { ...projectWith({ ...fixed, position: TOP_LEFT }), events: [] };
    expect(warnings({ ...project, overlay: { start: 'video_start', endMs: null } })).toHaveLength(1);
  });
});

describe('entre piezas', () => {
  it('avisa una vez, en la que queda encima: el logo, sobre la barra', () => {
    const expected = [
      { pieceId: 'fijo', other: { pieceId: 'barra' }, message: 'Se solapa con «Barra de desplazamiento»' },
    ];
    expect(warnings(projectWith(fixed, ticker))).toEqual(expected);
    expect(warnings(projectWith(ticker, fixed))).toEqual(expected);
  });

  it('no avisa si nunca coinciden en el tiempo', () => {
    const range = (fromMs: number, toMs: number) => ({ kind: 'range', fromMs, toMs }) as const;
    const first = { ...fixed, window: range(0, MINUTES) };
    const second = { ...fixed, id: 'otro', window: range(MINUTES, 2 * MINUTES) };
    expect(warnings(projectWith(first, second))).toEqual([]);
    expect(warnings(projectWith(first, { ...second, window: range(59_000, 90_000) }))).toHaveLength(1);
  });

  it('avisa aunque solo coincidan a ratos', () => {
    const bumper = createSponsorPiece('bumper', ['a'], 'cortinilla');
    const onTop = { ...fixed, position: bumper.position };
    expect(warnings(projectWith(bumper, onTop), 6 * MINUTES)).toHaveLength(1);
    // Antes de los cinco minutos no llega a salir.
    expect(warnings(projectWith(bumper, onTop), 4 * MINUTES)).toEqual([]);
  });

  it('ni la pantalla final ni una pieza sin patrocinadores se solapan con nada', () => {
    const closing = createSponsorPiece('closing', ['a']);
    const empty = { ...fixed, sponsorIds: [], position: TOP_LEFT };
    expect(warnings(projectWith(closing, empty))).toEqual([]);
    expect(pieceBox(projectWith(), closing, HD)).toBeNull();
  });
});

it('la barra ocupa la misma proporción a cualquier resolución', () => {
  const share = (width: number, height: number) =>
    pieceBox(projectWith(), ticker, { width, height })!.height / height;
  expect(share(1280, 720)).toBeCloseTo(share(3840, 2160), 2);
  expect(pieceBox(projectWith(), ticker, HD)).toEqual({ x: 0, y: 1000, width: 1920, height: 80 });
});
