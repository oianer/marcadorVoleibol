import 'fake-indexeddb/auto';
import { readFile } from 'node:fs/promises';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProjectFile, ScoreboardFile } from '../domain/package-format';
import type { Project, ScoreboardDesign } from '../domain/project';
import { DEFAULT_PRESENTATION } from '../domain/presentation';
import { placeScoreboard } from '../domain/scoreboard-placement';
import { sampleProject } from '../export/sample-project.testing';
import { IndexedDbProjectRepository } from '../storage/project-repository';
import { migrate, migrateStored } from './migrations';
import { readPackage } from './read-package';
import { openZip } from './zip-reader';

/** Exportado por la versión 1; no se regenera. */
const packageV1 = async () => new Blob([await readFile('../fixtures/match-v1.zip')]);

/** Lo que contiene, con los valores de E8. */
function expectedProject(): Project {
  const project = sampleProject();
  const [first, second] = project.designs as [ScoreboardDesign, ScoreboardDesign];
  return {
    ...project,
    // La versión 1 no tenía tiempos muertos.
    events: project.events.filter(({ type }) => type !== 'timeout'),
    designs: [
      { ...first, position: position('top-left', 40, 40) },
      // Solo un equipo tiene nombre corto.
      { ...second, nameStyle: 'short', position: position('bottom-right', 40, 60) },
    ],
  };
}

function position(anchor: ScoreboardDesign['position']['anchor'], x: number, y: number) {
  return {
    anchor,
    offsetX: expect.closeTo(x / 19.2, 10) as number,
    offsetY: expect.closeTo(y / 10.8, 10) as number,
  };
}

it('paquete de la versión 1', async () => {
  expect(await readPackage(await packageV1())).toEqual({ ok: true, project: expectedProject() });
});

it('la versión 1 queda sin presentación', async () => {
  const result = await readPackage(await packageV1());
  if (!result.ok) throw new Error(result.error);
  expect(result.project.presentation).toEqual(DEFAULT_PRESENTATION);
  expect(result.project.match).toMatchObject({ time: '', venue: '', note: '' });
  expect(result.project.teams.A.players).toEqual([]);
});

it('de la versión 3 a la última no cambia nada', () => {
  const raw = { project: { a: 1 }, scoreboard: { designs: [] } };
  expect(migrate(raw, 3)).toBe(raw);
});

it('los márgenes ya no forman parte del diseño', async () => {
  const result = await readPackage(await packageV1());
  expect(JSON.stringify(result)).not.toContain('margin');
});

describe('proyectos guardados en el navegador', () => {
  beforeEach(() => {
    vi.stubGlobal('indexedDB', new IDBFactory());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** La base de datos tal como la dejaba la versión 1. */
  async function storeV1(...projects: object[]): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('volleyscore', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('projects', { keyPath: 'id' });
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction('projects', 'readwrite');
        for (const project of projects) transaction.objectStore('projects').put(project);
        transaction.oncomplete = () => {
          database.close();
          resolve();
        };
      };
    });
  }

  async function projectV1(id: string): Promise<{ id: string }> {
    const zip = await openZip(await packageV1(), Infinity);
    const json = async <T>(name: string) =>
      JSON.parse(new TextDecoder().decode((await zip.read(name))!)) as T;
    const { teams, ...project } = await json<ProjectFile>('project.json');
    const { designs } = await json<ScoreboardFile>('design/scoreboard.json');
    const logos = sampleProject().teams;
    return {
      ...project,
      id,
      teams: { A: { ...teams.A, logo: logos.A.logo }, B: { ...teams.B, logo: logos.B.logo } },
      designs,
    } as { id: string };
  }

  it('se convierten todos al abrir la base de datos, sin perder nada', async () => {
    await storeV1(await projectV1('uno'), await projectV1('dos'));
    const projects = await new IndexedDbProjectRepository().list();
    expect(projects).toHaveLength(2);
    const expected = expectedProject();
    // En el navegador no pasan por el validador: los campos faltan, que equivale a desactivado y
    // a plano.
    const designs = expected.designs.map((design) => ({
      ...design,
      finish: undefined,
      visible: { ...design.visible, previousSets: undefined },
    }));
    for (const id of ['uno', 'dos']) expect(projects).toContainEqual({ ...expected, id, designs });
  });

  it('una sola vez', async () => {
    await storeV1(await projectV1('uno'));
    const repository = new IndexedDbProjectRepository();
    const project = (await repository.get('uno'))!;
    const changed = {
      ...project,
      rules: { ...project.rules, sets: project.rules.sets.map((set) => ({ ...set, maxTimeouts: 0 })) },
    };
    await repository.save(changed);
    expect(await new IndexedDbProjectRepository().get('uno')).toEqual(changed);
  });

  it('uno dañado no impide abrir los demás', async () => {
    await storeV1({ id: 'mal', updatedAt: '', designs: 3, teams: null }, await projectV1('bien'));
    expect(await new IndexedDbProjectRepository().get('bien')).toBeDefined();
  });
});

describe('aspecto conservado', () => {
  const migrateDesign = (design: object, shortNames: readonly [string, string] = ['', '']) => {
    const [A, B] = shortNames.map((shortName) => ({ shortName }));
    const { scoreboard } = migrate({ project: { teams: { A, B } }, scoreboard: { designs: [design] } }, 1);
    return (scoreboard as ScoreboardFile).designs[0]!;
  };

  it.each([
    ['horizontal', ['', ''], 'short'],
    ['horizontal', ['Uno', 'Dos'], 'short'],
    ['compact', ['', ''], 'abbreviation'],
    ['compact', ['Uno', 'Dos'], 'short'],
    ['compact', ['', 'Dos'], 'short'],
    ['compact', ['Uno', ''], 'short'],
  ] as const)('nombre en %s con nombres cortos %j: %s', (layout, shortNames, expected) => {
    expect(migrateDesign({ layout }, shortNames).nameStyle).toBe(expected);
  });

  it.each([720, 1080, 2160])('mismo sitio a %i líneas', (height) => {
    const video = { width: (height * 16) / 9, height };
    const unit = height / 1080;
    for (const margin of [0, 3, 41, 300, 486]) {
      const migrated = migrateDesign({
        position: { anchor: 'top-left', marginX: margin, marginY: margin },
      });
      const size = { width: 300, height: 90 };
      const placed = placeScoreboard(size, { ...migrated, scale: 1 }, video);
      expect(placed).toMatchObject({ x: Math.round(margin * unit), y: Math.round(margin * unit) });
    }
  });

  it('un margen excesivo sigue limitado al 45 %', () => {
    const { position } = migrateDesign({ position: { anchor: 'top-left', marginX: 9999, marginY: 500 } });
    expect(position).toEqual({ anchor: 'top-left', offsetX: 45, offsetY: 45 });
  });
});

it.each([null, 3, [], {}, { rules: 1, events: [null, { type: 'set_start' }], teams: { A: 1 } }])(
  'no falla con datos incorrectos: %j',
  (value) => {
    migrate({ project: value, scoreboard: { designs: [value, { position: value }] } }, 1);
    migrate({ project: value, scoreboard: value }, 1);
    migrateStored(value, 1);
  },
);
