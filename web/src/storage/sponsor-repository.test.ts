import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakePng, sampleSponsor } from '../domain/sponsor.testing';
import { IndexedDbSponsorRepository } from './sponsor-repository';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});

afterEach(() => vi.unstubAllGlobals());

describe('IndexedDbSponsorRepository', () => {
  it('conserva los patrocinadores al volver a abrir la base de datos', async () => {
    const sponsor = sampleSponsor('Goxua', { slogan: 'Pan de siempre', logo: fakePng(3, 2) });
    await new IndexedDbSponsorRepository().save([sponsor]);
    expect(await new IndexedDbSponsorRepository().list()).toEqual([sponsor]);
  });

  it('guardar uno con el mismo identificador lo sustituye', async () => {
    const repository = new IndexedDbSponsorRepository();
    await repository.save([sampleSponsor('Goxua')]);
    await repository.save([sampleSponsor('Goxua', { name: 'Goxua S. L.' })]);
    expect((await repository.list()).map(({ name }) => name)).toEqual(['Goxua S. L.']);
  });

  it('quitar uno deja los demás', async () => {
    const repository = new IndexedDbSponsorRepository();
    await repository.save([sampleSponsor('Uno'), sampleSponsor('Dos')]);
    await repository.delete('uno');
    expect((await repository.list()).map(({ id }) => id)).toEqual(['dos']);
  });

  it('no usa la base de datos de los proyectos', async () => {
    await new IndexedDbSponsorRepository().save([sampleSponsor('Goxua')]);
    const databases = await indexedDB.databases();
    expect(databases.map(({ name }) => name)).toEqual(['volleyscore-sponsors']);
  });
});
