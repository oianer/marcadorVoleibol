import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createProject } from '../domain/create-project';
import type { Project } from '../domain/project';
import { exportProject, packageFiles } from '../export/export-project';
import {
  incompleteProject,
  presentationProject,
  SAMPLE_OPTIONS,
  sampleProject,
} from '../export/sample-project.testing';
import { createZip } from '../export/zip-writer';
import { ProjectStore } from '../services/project-store';
import { IndexedDbProjectRepository } from '../storage/project-repository';
import { importProject, type AskConflict, type ConflictChoice } from './import-project';
import { migrate, type Migration } from './migrations';
import { readPackage } from './read-package';

const pack = (project: Project) => exportProject(project, SAMPLE_OPTIONS);

/** Paquete con algunos archivos cambiados; `null` los quita. */
async function packWith(changes: Record<string, string | null>): Promise<Blob> {
  const files = await packageFiles(sampleProject(), SAMPLE_OPTIONS);
  return createZip(
    files.flatMap((file) => {
      const change = changes[file.name];
      if (change === null) return [];
      return [change === undefined ? file : { ...file, bytes: new TextEncoder().encode(change) }];
    }),
  );
}

/** Paquete con un valor cambiado dentro de un archivo JSON; `undefined` lo quita. */
async function packSetting(file: string, path: string, value: unknown): Promise<Blob> {
  const files = await packageFiles(sampleProject(), SAMPLE_OPTIONS);
  const { bytes } = files.find(({ name }) => name === file)!;
  const content = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
  const keys = path.split('.');
  const last = keys.pop()!;
  const parent = keys.reduce((node, key) => node[key] as Record<string, unknown>, content);
  parent[last] = value;
  return packWith({ [file]: JSON.stringify(content) });
}

async function errorOf(file: Blob): Promise<string> {
  const result = await readPackage(file);
  return result.ok ? 'Se ha aceptado.' : result.error;
}

function isolatedSet(): Project {
  const project = sampleProject();
  const previousSets = { kind: 'won', won: { A: 0, B: 1 } } as const;
  return { ...project, initialState: { ...project.initialState, previousSets } };
}

function withPreviousSets(): Project {
  const project = sampleProject();
  const designs = project.designs.map((design) => ({
    ...design,
    visible: { ...design.visible, previousSets: true },
  }));
  return { ...project, designs };
}

function withFinish(finish: 'flat' | 'broadcast'): Project {
  const project = sampleProject();
  return { ...project, designs: project.designs.map((design) => ({ ...design, finish })) };
}

describe('readPackage', () => {
  it.each([
    ['completo', sampleProject()],
    ['incompleto', incompleteProject()],
    ['recién creado', createProject({ name: 'Nuevo' })],
    ['set aislado', isolatedSet()],
    ['con sets anteriores', withPreviousSets()],
    ['con acabado televisivo', withFinish('broadcast')],
    ['con presentación', presentationProject()],
    ['importado de la nube', { ...sampleProject(), liveSource: { code: 'ABC234', setNumber: 2 } }],
    ['importado entero de la nube', { ...sampleProject(), liveSource: { code: 'ABC234', setNumber: null } }],
  ])('devuelve un proyecto idéntico: %s', async (_, project) => {
    expect(await readPackage(await pack(project))).toEqual({ ok: true, project });
  });

  it('solo necesita los archivos de origen', async () => {
    const file = await packWith({ 'overlay/timeline.json': null, 'overlay/frames/0001.svg': null });
    expect(await readPackage(file)).toEqual({ ok: true, project: sampleProject() });
  });

  it('sin la opción de sets anteriores, está desactivada', async () => {
    const path = 'designs.0.visible.previousSets';
    const file = await packSetting('design/scoreboard.json', path, undefined);
    expect(await readPackage(file)).toEqual({ ok: true, project: sampleProject() });
  });

  it('sin el acabado, es plano', async () => {
    const file = await packSetting('design/scoreboard.json', 'designs.1.finish', undefined);
    expect(await readPackage(file)).toEqual({ ok: true, project: withFinish('flat') });
  });

  it('descarta lo que no conoce', async () => {
    const file = await packSetting('project.json', 'extra', 1);
    expect(await readPackage(file)).toEqual({ ok: true, project: sampleProject() });
  });

  it.each([
    ['un código que no es de lectura', { code: 'abc', setNumber: 1 }],
    ['un set que no es un número', { code: 'ABC234', setNumber: '2' }],
  ])('rechaza el origen en la nube con %s', async (_, liveSource) => {
    expect(await errorOf(await packSetting('project.json', 'liveSource', liveSource))).toContain('liveSource');
  });

  it('no es un ZIP', async () => {
    expect(await errorOf(new Blob(['hola']))).toContain('no es un ZIP');
  });

  it.each([
    'metadata/version.json',
    'project.json',
    'design/scoreboard.json',
    'assets/team_a_logo.png',
  ])('falta o está dañado %s', async (name) => {
    expect(await errorOf(await packWith({ [name]: null }))).toContain(`falta el archivo ${name}`);
    const error = await errorOf(await packWith({ [name]: '{"a":' }));
    expect(error).toContain(name);
    expect(error).toMatch(/dañado|no es válido/);
  });

  it('versión futura, aunque el resto sea irreconocible', async () => {
    const file = await packWith({
      'metadata/version.json': '{"schema_version": 5}',
      'project.json': null,
    });
    expect(await errorOf(file)).toContain('aplicación más reciente');
  });

  it.each(['null', '{}', '{"schema_version": "1"}', '{"schema_version": 0}'])(
    'versión no válida: %s',
    async (content) => {
      const file = await packWith({ 'metadata/version.json': content });
      expect(await errorOf(file)).toContain('versión válida');
    },
  );

  it('contenido excesivo', async () => {
    const file = await packWith({ 'project.json': ' '.repeat(60 * 1024 * 1024) });
    expect(file.size).toBeLessThan(1024 * 1024);
    expect(await errorOf(file)).toContain('ocupa demasiado');
  });

  it.each<[string, unknown]>([
    ['id', '../x'],
    ['id', undefined],
    ['updatedAt', 'ayer'],
    ['match', null],
    ['match.name', ' '],
    ['match.videoDurationMs', 1.5],
    ['teams.A.colors.primary', 'url(http://x)'],
    ['teams.A.logo.file', 'assets/team_b_logo.png'],
    ['teams.B', undefined],
    ['rules.bestOf', 4],
    ['rules.sets.0.targetPoints', 0],
    ['initialState.serving', 'C'],
    ['initialState.previousSets.kind', 'toString'],
    ['initialState.score.A', -1],
    ['initialState.timeouts', undefined],
    ['rules.sets.0.maxTimeouts', -1],
    ['rules.sets.0.maxTimeouts', 6],
    ['events.5.team', undefined],
    ['events.0.payload.timeouts', undefined],
    ['events', {}],
    ['events.0', null],
    ['events.0.type', 'otro'],
    ['events.0.payload.score', { A: 1 }],
    ['events.1.team', undefined],
    ['events.1.videoTimeMs', undefined],
    ['events.1.videoTimeMs', '10'],
    ['overlay.start', ''],
    ['overlay.endMs', -1],
    ['match.time', '25:00'],
    ['match.time', '9:30'],
    ['match.venue', undefined],
    ['teams.A.players', undefined],
    ['teams.A.players', [{ number: 100, name: '', libero: false }]],
    ['teams.A.players', [{ number: 1.5, name: '', libero: false }]],
    ['teams.B.players', [{ number: 1, name: 'Ane' }]],
    ['presentation', undefined],
    ['presentation.cover.durationMs', 2999],
    ['presentation.lineup.durationMs', 30_001],
    ['presentation.lineup.enabled', 'sí'],
  ])('project.json con %s = %j', async (path, value) => {
    const error = await errorOf(await packSetting('project.json', path, value));
    expect(error).toContain(`project.json → ${path.split('.')[0]}`);
  });

  it.each<[string, unknown]>([
    ['designs', null],
    ['designs.0.fontFamily', 'Comic Sans'],
    ['designs.0.opacity', 2],
    ['designs.0.sizes.score', null],
    ['designs.0.position.anchor', 'top'],
    ['designs.0.position.offsetX', -1],
    ['designs.0.position.offsetY', 100.5],
    ['designs.0.nameStyle', 'otro'],
    ['designs.0.visible.timeouts', undefined],
    ['designs.0.visible.previousSets', 1],
    ['designs.0.finish', 'brillante'],
    ['designs.0.scale', 0],
  ])('design/scoreboard.json con %s = %j', async (path, value) => {
    const error = await errorOf(await packSetting('design/scoreboard.json', path, value));
    expect(error).toContain('design/scoreboard.json → designs');
  });

  it.each<[string, unknown]>([
    ['designs', []],
    ['designs.1.id', 'otro'],
  ])('falta el diseño activo: %s = %j', async (path, value) => {
    const file = await packSetting('design/scoreboard.json', path, value);
    expect(await errorOf(file)).toContain('no contiene el diseño');
  });

  it('identificadores de evento repetidos', async () => {
    const id = sampleProject().events[1]!.id;
    expect(await errorOf(await packSetting('project.json', 'events.0.id', id))).toContain('events');
  });

  it('dorsal repetido: se explica', async () => {
    const players = [7, 3, 7].map((number) => ({ number, name: '', libero: false }));
    const file = await packSetting('project.json', 'teams.B.players', players);
    expect(await errorOf(file)).toBe(
      'La alineación de Los <Tigres> no es válida. El dorsal 7 está repetido: cada deportista ' +
        'necesita uno distinto.',
    );
  });

  it('más de 14 jugadoras', async () => {
    const players = Array.from({ length: 15 }, (_, number) => ({ number, name: '', libero: false }));
    const file = await packSetting('project.json', 'teams.A.players', players);
    expect(await errorOf(file)).toContain('Como mucho, 14 personas por equipo.');
  });

  it('estado inicial imposible', async () => {
    const file = await packSetting('project.json', 'initialState.setNumber', 4);
    expect(await errorOf(file)).toContain('Para empezar en el set 4');
  });

  it('las medidas del escudo no son las del PNG', async () => {
    const file = await packSetting('project.json', 'teams.A.logo.width', 17);
    expect(await errorOf(file)).toContain('assets/team_a_logo.png');
  });
});

describe('migrate', () => {
  const step = (name: string): Migration => (raw) => ({
    ...raw,
    project: `${String(raw.project)} ${name}`,
  });

  it.each([
    [1, ' 1→2 2→3'],
    [2, ' 2→3'],
    [3, ''],
  ])('desde la versión %i encadena las que faltan', (from, expected) => {
    const raw = { project: '', scoreboard: null };
    expect(migrate(raw, from, [step('1→2'), step('2→3')], 3).project).toBe(expected);
  });
});

describe('importProject', () => {
  let repository: IndexedDbProjectRepository;
  let store: ProjectStore;

  beforeEach(() => {
    vi.stubGlobal('indexedDB', new IDBFactory());
    repository = new IndexedDbProjectRepository();
    store = new ProjectStore(repository);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const choose = (choice: ConflictChoice) => vi.fn<AskConflict>(async () => choice);
  /** El mismo proyecto que se importa, con otro contenido. */
  const existing = (): Project => {
    const project = sampleProject();
    return { ...project, match: { ...project.match, name: 'El de aquí' }, events: [] };
  };

  it('en otro navegador queda idéntico y abierto, sin preguntar', async () => {
    const project = sampleProject();
    const ask = choose('cancel');
    const result = await importProject(store, await pack(project), ask);
    expect(result).toEqual({ kind: 'imported', project });
    expect(await repository.list()).toEqual([project]);
    expect(store.state.project).toEqual(project);
    expect(ask).not.toHaveBeenCalled();
  });

  it('si no es válido, no se guarda nada', async () => {
    const file = await packSetting('project.json', 'events.3.team', 'C');
    const result = await importProject(store, file, choose('replace'));
    expect(result).toMatchObject({ kind: 'failed' });
    expect(await repository.list()).toEqual([]);
  });

  it('si ya existe y se elige copia, quedan ambos', async () => {
    const before = existing();
    await store.add(before);
    const ask = choose('copy');
    await importProject(store, await pack(sampleProject()), ask);
    expect(ask).toHaveBeenCalledWith(before, sampleProject());
    const projects = await repository.list();
    expect(projects).toHaveLength(2);
    expect(projects).toContainEqual(before);
    const copy = projects.find(({ id }) => id !== before.id)!;
    expect(copy.match.name).toBe('Final (copia)');
    expect(copy.events).toEqual(sampleProject().events);
  });

  it('si se elige reemplazar, queda el importado y no se deshace hacia el anterior', async () => {
    await store.add(existing());
    store.updateEvents(() => sampleProject().events.slice(0, 2));
    await importProject(store, await pack(sampleProject()), choose('replace'));
    expect(await repository.list()).toEqual([sampleProject()]);
    expect(store.canUndo).toBe(false);
  });

  it('si se cancela, no cambia nada', async () => {
    const before = existing();
    await store.add(before);
    const result = await importProject(store, await pack(sampleProject()), choose('cancel'));
    expect(result).toEqual({ kind: 'cancelled' });
    expect(await repository.list()).toEqual([before]);
  });
});
