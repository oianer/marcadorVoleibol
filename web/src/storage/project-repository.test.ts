import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDesign, createProject } from '../domain/create-project';
import type { Project } from '../domain/project';
import { IndexedDbProjectRepository } from './project-repository';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Proyecto con escudo, varios diseños y todos los tipos de evento. */
function fullProject(): Project {
  const base = createProject({ name: 'Final' });
  const event = (id: string, videoTimeMs: number | null) => ({
    id,
    videoTimeMs,
    recordedAt: base.createdAt,
  });
  return {
    ...base,
    teams: {
      ...base.teams,
      A: {
        ...base.teams.A,
        logo: { png: new Uint8Array([137, 80, 78, 71, 0, 255]), width: 2, height: 1 },
      },
    },
    designs: [...base.designs, createDesign('Otro')],
    events: [
      {
        ...event('1', 0),
        type: 'set_start',
        payload: {
          setNumber: 1,
          score: { A: 0, B: 0 },
          serving: 'A',
          targetPoints: 25,
          minLead: 2,
          maxTimeouts: 2,
          timeouts: { A: 0, B: 0 },
        },
      },
      { ...event('2', 18500), type: 'point', team: 'B', payload: {} },
      { ...event('3', null), type: 'serve_change', team: 'A', payload: {} },
      { ...event('4', 20000), type: 'score_correction', payload: { score: { A: 25, B: 1 } } },
      { ...event('5', 20000), type: 'set_end', payload: {} },
    ],
  };
}

describe('IndexedDbProjectRepository', () => {
  it('conserva el proyecto completo al volver a abrir la base de datos', async () => {
    const project = fullProject();
    await new IndexedDbProjectRepository().save(project);
    expect(await new IndexedDbProjectRepository().get(project.id)).toEqual(project);
  });

  it('devuelve undefined si el proyecto no existe', async () => {
    expect(await new IndexedDbProjectRepository().get('no')).toBeUndefined();
  });

  it('guardar de nuevo sustituye al anterior', async () => {
    const repository = new IndexedDbProjectRepository();
    const project = createProject({ name: 'Uno' });
    await repository.save(project);
    await repository.save({ ...project, match: { ...project.match, name: 'Dos' } });
    expect((await repository.list()).map((p) => p.match.name)).toEqual(['Dos']);
  });

  it('lista del más reciente al más antiguo', async () => {
    const repository = new IndexedDbProjectRepository();
    for (const day of ['02', '03', '01']) {
      await repository.save(createProject({ name: day }, new Date(`2026-12-${day}`)));
    }
    expect((await repository.list()).map((p) => p.match.name)).toEqual(['03', '02', '01']);
  });

  it('elimina solo el indicado', async () => {
    const repository = new IndexedDbProjectRepository();
    const [a, b] = [createProject({ name: 'A' }), createProject({ name: 'B' })];
    await repository.save(a);
    await repository.save(b);
    await repository.delete(a.id);
    expect(await repository.list()).toEqual([b]);
  });

  it('falla si la transacción se cancela aunque la escritura se aceptase', async () => {
    const repository = new IndexedDbProjectRepository();
    const project = createProject({ name: 'A' });
    const put = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (
      this: IDBObjectStore,
      value: unknown,
    ) {
      const request = put.call(this, value);
      request.addEventListener('success', () => this.transaction.abort());
      return request;
    });
    await expect(repository.save(project)).rejects.toThrow();
    expect(await repository.list()).toEqual([]);
  });

  it('vuelve a intentar abrir la base de datos si falla', async () => {
    const repository = new IndexedDbProjectRepository();
    vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
      throw new DOMException('Bloqueado', 'SecurityError');
    });
    await expect(repository.list()).rejects.toThrow('Bloqueado');
    expect(await repository.list()).toEqual([]);
  });

  it('deja que otra pestaña actualice la base de datos', async () => {
    const repository = new IndexedDbProjectRepository();
    await repository.list();
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase('volleyscore');
      request.onsuccess = () => resolve();
      request.onblocked = () => reject(new Error('bloqueada'));
    });
    expect(await repository.list()).toEqual([]);
  });
});
