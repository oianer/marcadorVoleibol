import { describe, expect, it } from 'vitest';
import { createLiveMatch, withReadCode, type LiveMatch } from '../domain/live-match';
import type { LiveMatchRepository } from '../storage/live-match-repository';
import type { SummaryResult } from './live-cloud-client';
import { availableMatches } from './live-match-pruner';

const match = (code: string | null): LiveMatch => {
  const created = createLiveMatch({
    teams: { A: { name: 'Peñón', color: '#1d4ed8' }, B: { name: 'Ugao', color: '#b91c1c' } },
    bestOf: 3,
    firstServe: 'A',
  });
  return code === null ? created : withReadCode(created, code);
};

/** Repositorio en memoria. */
function repository(matches: LiveMatch[]): LiveMatchRepository & { readonly ids: () => string[] } {
  const stored = new Map(matches.map((item) => [item.id, item]));
  return {
    list: async () => [...stored.values()],
    get: async (id) => stored.get(id),
    save: async (item) => void stored.set(item.id, item),
    delete: async (id) => void stored.delete(id),
    ids: () => [...stored.keys()],
  };
}

const cloud = (answers: Record<string, SummaryResult['kind']>) => ({
  readSummary: async (code: string) => ({ kind: answers[code] }) as SummaryResult,
});

describe('partidos anteriores', () => {
  it('quita del dispositivo los que la nube ya no tiene', async () => {
    const kept = match('AAAAAA');
    const gone = match('BBBBBB');
    const live = repository([kept, gone]);
    const result = await availableMatches(live, cloud({ AAAAAA: 'summary', BBBBBB: 'missing' }));
    expect(result.map((item) => item.id)).toEqual([kept.id]);
    expect(live.ids()).toEqual([kept.id]);
  });

  it('sin conexión o sin respuesta de la nube no quita ninguno', async () => {
    const live = repository([match('AAAAAA'), match('BBBBBB')]);
    const result = await availableMatches(live, cloud({ AAAAAA: 'offline', BBBBBB: 'unavailable' }));
    expect(result).toHaveLength(2);
    expect(live.ids()).toHaveLength(2);
  });

  it('da los que aún no tienen código, sin preguntar a la nube', async () => {
    const pending = match(null);
    const result = await availableMatches(repository([pending]), cloud({}));
    expect(result.map((item) => item.id)).toEqual([pending.id]);
  });
});
