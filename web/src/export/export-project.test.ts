import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createProject } from '../domain/create-project';
import type { ProjectFile, TimelineFile, VersionFile } from '../domain/package-format';
import type { Project } from '../domain/project';
import { exportFileName, packageFiles } from './export-project';
import { incompleteProject, SAMPLE_OPTIONS, sampleProject } from './sample-project.testing';

async function pack(project: Project) {
  const list = await packageFiles(project, SAMPLE_OPTIONS);
  const files = new Map(list.map(({ name, bytes }) => [name, bytes]));
  const text = (name: string) => new TextDecoder().decode(files.get(name));
  const json = <T>(name: string) => JSON.parse(text(name)) as T;
  const timeline = json<TimelineFile>('overlay/timeline.json');
  return { names: [...files.keys()], files, text, json, timeline };
}

const isFrame = (name: string) => name.startsWith('overlay/frames/');
const texts = (svg: string) => [...svg.matchAll(/<text[^>]*>([^<]*)</g)].map((match) => match[1]);

describe('contenido', () => {
  it('tiene los archivos del formato', async () => {
    const { names } = await pack(sampleProject());
    expect(names.filter((name) => !isFrame(name))).toEqual([
      'metadata/version.json',
      'project.json',
      'design/scoreboard.json',
      'assets/team_a_logo.png',
      'assets/team_b_logo.png',
      'overlay/timeline.json',
    ]);
  });

  it('separa los diseños y los escudos del proyecto', async () => {
    const project = sampleProject();
    const { files, json } = await pack(project);
    const file = json<ProjectFile>('project.json');
    expect(file).not.toHaveProperty('designs');
    expect(file.teams.B.logo).toEqual({ file: 'assets/team_b_logo.png', width: 12, height: 16 });
    expect(file.events).toEqual(project.events);
    expect(json('design/scoreboard.json')).toEqual({ designs: project.designs });
    expect(files.get('assets/team_a_logo.png')).toEqual(project.teams.A.logo!.png);
  });

  it('indica la versión', async () => {
    const { json } = await pack(sampleProject());
    expect(json<VersionFile>('metadata/version.json')).toEqual({
      schema_version: 2,
      application: 'VolleyScore',
      version: expect.any(String),
      createdAt: '2026-12-07T20:00:00.000Z',
    });
  });
});

describe('línea temporal', () => {
  it('apunta a una imagen por marcador distinto, sin sobrar ni faltar ninguna', async () => {
    const { names, timeline } = await pack(sampleProject());
    expect(timeline).toMatchObject({ renderable: true, problems: [], endMs: 55_000, scale: 1.25 });
    expect(timeline.states.map(({ fromMs }) => fromMs)).toEqual([
      2000, 10_000, 18_500, 25_033, 27_000, 30_000, 35_000, 40_000, 45_000, 48_000, 50_000,
    ]);
    const frames = names.filter(isFrame);
    expect(frames).toHaveLength(10);
    expect(new Set(timeline.states.map(({ frame }) => frame))).toEqual(new Set(frames));
    expect(timeline.states[8]!.frame).toBe(timeline.states[10]!.frame);
  });

  it('las imágenes son las del diseño activo, con el marcador de cada momento', async () => {
    const { text, timeline } = await pack(sampleProject());
    const shown = timeline.states.map(({ frame }) => texts(text(frame)));
    expect(shown[2]).toEqual(['ÑUÑ', '0', '1', 'TIG', '1', '1']);
    const notice = 'TIEMPO MUERTO · ÑUÑ';
    expect(shown[4]).toEqual(['ÑUÑ', '0', '2', 'TIG', '1', '2', notice]);
    expect(shown.map((frame) => frame.includes(notice)).indexOf(true)).toBe(4);
    expect(shown.map((frame) => frame.includes(notice)).lastIndexOf(true)).toBe(6);
    expect(shown[7]).toEqual(['ÑUÑ', '1', '25', 'TIG', '1', '22']);
    const { width, height } = timeline.size;
    for (const { frame } of timeline.states) {
      expect(text(frame)).toContain(` width="${width}" height="${height}" `);
    }
  });

  it('lleva las huellas de los archivos de los que deriva', async () => {
    const { files, timeline } = await pack(sampleProject());
    expect(Object.keys(timeline.sources)).toEqual(['project.json', 'design/scoreboard.json']);
    for (const [name, hash] of Object.entries(timeline.sources)) {
      expect(hash).toBe(createHash('sha256').update(files.get(name)!).digest('hex'));
    }
  });
});

describe('sets anteriores', () => {
  it.each(['horizontal', 'compact'] as const)('%s: todas las imágenes miden igual', async (layout) => {
    const base = sampleProject();
    const designs = base.designs.map((design) => ({
      ...design,
      layout,
      visible: { ...design.visible, previousSets: true },
    }));
    const { text, timeline } = await pack({ ...base, designs });
    const { width, height } = timeline.size;
    for (const { frame } of timeline.states) {
      expect(text(frame)).toContain(` width="${width}" height="${height}" `);
    }
    // El 1.º, 20-25, se ve desde el principio; el 2.º, 25-22, desde que empieza el 3.º.
    const dimmed = (frame: string) =>
      [...frame.matchAll(/<text[^>]*opacity="0.55"[^>]*>(\d+)</g)].map((match) => match[1]);
    const shown = timeline.states.map(({ frame }) => dimmed(text(frame)));
    expect(shown[7]).toEqual(['20']);
    expect(shown[8]).toEqual(['20', '22']);
  });
});

describe('fin del partido', () => {
  it.each(['horizontal', 'compact'] as const)('%s: todas las imágenes miden igual', async (layout) => {
    const base = sampleProject();
    const { initialState } = base;
    const project: Project = {
      ...base,
      // Con 1-0 para A, el set que gana en 40 s decide el partido.
      rules: { ...base.rules, bestOf: 3 },
      initialState: { ...initialState, previousSets: { kind: 'won', won: { A: 1, B: 0 } } },
      events: base.events.filter(({ videoTimeMs }) => videoTimeMs! <= 40_000),
      designs: base.designs.map((design) => ({
        ...design,
        layout,
        visible: { ...design.visible, setsWon: false, timeoutNotice: false },
      })),
    };
    const { text, timeline } = await pack(project);
    const { width, height } = timeline.size;
    const shown = timeline.states.map(({ frame }) => text(frame));
    for (const svg of shown) expect(svg).toContain(` width="${width}" height="${height}" `);
    expect(shown.map((svg) => svg.includes('FIN DEL PARTIDO')).indexOf(true)).toBe(shown.length - 1);
    expect(timeline.states.at(-1)!.fromMs).toBe(40_000);
  });
});

describe('proyectos incompletos', () => {
  it('se exportan marcados como no aptos para vídeo', async () => {
    const project = incompleteProject();
    const { names, json, timeline } = await pack(project);
    expect(timeline.renderable).toBe(false);
    expect(timeline.problems).toHaveLength(3);
    expect(timeline.states).toEqual([]);
    expect(names.some(isFrame)).toBe(false);
    expect(json<ProjectFile>('project.json').events).toEqual(project.events);
  });

  it('también los recién creados', async () => {
    const { timeline } = await pack(createProject({ name: 'Nuevo' }));
    expect(timeline).toMatchObject({ renderable: false, states: [] });
  });
});

it.each([
  ['Final', '2026-12-07', '2026-12-07 Final.zip'],
  ['A/B: "ida" <1>?', '', 'A B ida 1.zip'],
  ['???', '', 'partido.zip'],
  ['🏐'.repeat(100), '', `${'🏐'.repeat(80)}.zip`],
])('nombre de archivo de %s', (name, date, expected) => {
  expect(exportFileName({ match: { ...sampleProject().match, name, date } })).toBe(expected);
});
