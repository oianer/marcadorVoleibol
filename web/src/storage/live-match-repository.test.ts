import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLiveMatch, scorePoint, viewLiveMatch, type LiveMatch } from '../domain/live-match';
import { IndexedDbLiveMatchRepository } from './live-match-repository';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const match = (): LiveMatch =>
  scorePoint(
    createLiveMatch({
      teams: { A: { name: 'Peñón', color: '#1d4ed8' }, B: { name: 'Ugao', color: '#b91c1c' } },
      bestOf: 3,
      firstServe: 'A',
    }),
    'B',
  );

/** Guarda el registro tal cual, como lo dejó una versión anterior. */
async function putRaw(name: string, value: object): Promise<void> {
  const repository = new IndexedDbLiveMatchRepository(name);
  await repository.list(); // crea la base de datos
  const request = indexedDB.open(name, 1);
  const database = await new Promise<IDBDatabase>((resolve) => {
    request.onsuccess = () => resolve(request.result);
  });
  await new Promise<void>((resolve) => {
    const transaction = database.transaction('matches', 'readwrite');
    transaction.objectStore('matches').put(value);
    transaction.oncomplete = () => resolve();
  });
  database.close();
}

describe('partidos guardados', () => {
  it('guarda y recupera reglas, lo que se puede rehacer y el intercambio', async () => {
    const repository = new IndexedDbLiveMatchRepository('nuevo');
    const saved = { ...match(), swapped: true };
    await repository.save(saved);
    expect(await repository.get(saved.id)).toEqual(saved);
  });

  it('un partido guardado sin reglas, rehacer ni intercambio se abre igual que antes', async () => {
    const current = match();
    const older: Record<string, unknown> = { ...current };
    delete older.rules;
    delete older.redo;
    delete older.swapped;
    await putRaw('antiguo', older);
    const opened = (await new IndexedDbLiveMatchRepository('antiguo').get(current.id))!;
    expect(opened).toEqual(current);
    expect(opened.rules).toEqual({
      bestOf: 3,
      sets: [
        { targetPoints: 25, minLead: 2, maxTimeouts: 2 },
        { targetPoints: 25, minLead: 2, maxTimeouts: 2 },
        { targetPoints: 15, minLead: 2, maxTimeouts: 2 },
      ],
    });
    expect(viewLiveMatch(opened).state.set!.score).toEqual({ A: 0, B: 1 });
    expect(viewLiveMatch(opened).canRedo).toBe(false);
  });
});
