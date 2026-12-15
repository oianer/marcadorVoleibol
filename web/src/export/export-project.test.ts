import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { APP_VERSION } from '../domain/app-info';
import { createProject } from '../domain/create-project';
import type { ProjectFile, TimelineFile, VersionFile } from '../domain/package-format';
import type { Project } from '../domain/project';
import { exportFileName, packageFiles } from './export-project';
import { activeDesign } from '../domain/designs';
import { drawCover, drawLineup, INTRO_LOGO_SIZE } from '../domain/presentation-svg';
import type { PerTeam, ScoreboardDesign, Team } from '../domain/project';
import {
  friendlyProject,
  incompleteProject,
  presentationProject,
  SAMPLE_OPTIONS,
  sampleProject,
} from './sample-project.testing';

async function pack(project: Project, options = SAMPLE_OPTIONS) {
  const list = await packageFiles(project, options);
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
      schema_version: 3,
      application: 'Marcador',
      version: '0.0.0',
      createdAt: '2026-12-07T20:00:00.000Z',
    });
  });

  it('un amistoso lleva la versión 4; lo demás, la 3, que abren las versiones anteriores', async () => {
    const version = async (project: Project) =>
      (await pack(project)).json<VersionFile>('metadata/version.json').schema_version;
    expect(await version(friendlyProject())).toBe(4);
    const sample = sampleProject();
    expect(await version({ ...sample, rules: { bestOf: 3, sets: sample.rules.sets.slice(0, 3) } })).toBe(3);
    // Un fin del partido en otro formato no tiene efecto, pero solo la versión 4 lo conoce.
    const ended = friendlyProject().events.at(-1)!;
    expect(await version({ ...sample, events: [...sample.events, ended] })).toBe(4);
  });

  it('escribe la versión de la aplicación, no la de package.json', async () => {
    const { json } = await pack(sampleProject(), { ...SAMPLE_OPTIONS, version: APP_VERSION });
    expect(json<VersionFile>('metadata/version.json').version).toBe(APP_VERSION);
    expect(APP_VERSION).not.toBe('0.0.0');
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

describe('presentación', () => {
  const isIntro = (name: string) => name.startsWith('overlay/intro/');

  it('sin presentación, ninguna pantalla', async () => {
    const { names, timeline } = await pack(sampleProject());
    expect(timeline.intro).toEqual({ background: '#0f172a', screens: [] });
    expect(names.some(isIntro)).toBe(false);
  });

  it('la portada y luego la alineación, con su duración', async () => {
    const project = presentationProject();
    const { names, text, timeline } = await pack(project);
    expect(timeline.intro).toEqual({
      background: activeDesign(project).colors.background,
      screens: [
        { frame: 'overlay/intro/0001.svg', durationMs: 3000 },
        { frame: 'overlay/intro/0002.svg', durationMs: 4000 },
      ],
    });
    expect(names.slice(-2)).toEqual(['overlay/intro/0001.svg', 'overlay/intro/0002.svg']);
    const source = { match: project.match, teams: project.teams, design: activeDesign(project) };
    expect(text('overlay/intro/0001.svg')).toBe(drawCover(source, SAMPLE_OPTIONS.measure));
    expect(text('overlay/intro/0002.svg')).toBe(drawLineup(source, SAMPLE_OPTIONS.measure));
  });

  it('solo la alineación', async () => {
    const base = presentationProject();
    const project = { ...base, presentation: { ...base.presentation, cover: { enabled: false, durationMs: 8000 } } };
    const { text, timeline } = await pack(project);
    expect(timeline.intro.screens).toEqual([{ frame: 'overlay/intro/0001.svg', durationMs: 4000 }]);
    expect(text('overlay/intro/0001.svg')).toContain('>Sara<');
  });

  it('la alineación sin jugadoras no se incluye', async () => {
    const base = presentationProject();
    const teams = { A: { ...base.teams.A, players: [] }, B: { ...base.teams.B, players: [] } };
    const { names, timeline } = await pack({ ...base, teams });
    expect(timeline.intro.screens).toEqual([{ frame: 'overlay/intro/0001.svg', durationMs: 3000 }]);
    expect(names.filter(isIntro)).toEqual(['overlay/intro/0001.svg']);
  });

  it('sin apto para vídeo, ninguna pantalla, como el marcador', async () => {
    const project = { ...incompleteProject(), presentation: presentationProject().presentation };
    const { names, timeline } = await pack(project);
    expect(timeline.intro.screens).toEqual([]);
    expect(names.some(isIntro)).toBe(false);
  });

  it('los escudos, reducidos al tamaño en que se ven en la portada', async () => {
    const sides: number[] = [];
    const reduceLogos = async (teams: PerTeam<Team>, { sizes, scale }: ScoreboardDesign) => {
      sides.push(sizes.logo * scale);
      return teams;
    };
    await pack(presentationProject(), { ...SAMPLE_OPTIONS, reduceLogos });
    expect(sides).toContain(INTRO_LOGO_SIZE);
  });

  it('las huellas cubren los datos de la presentación', async () => {
    const { files, timeline } = await pack(presentationProject());
    const hash = createHash('sha256').update(files.get('project.json')!).digest('hex');
    expect(timeline.sources['project.json']).toBe(hash);
    expect(new TextDecoder().decode(files.get('project.json'))).toContain('"presentation"');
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
