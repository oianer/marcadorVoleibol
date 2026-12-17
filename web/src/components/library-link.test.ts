import { afterEach, describe, expect, it, vi } from 'vitest';
import { sampleSponsor } from '../domain/sponsor.testing';
import { revealIfAny, type Revealable } from './library-link';

const library = (...names: string[]) => {
  const sponsors = names.map((name) => sampleSponsor(name));
  return { list: vi.fn(async () => [...sponsors]), sponsors };
};

afterEach(() => vi.restoreAllMocks());

describe('enlace «Patrocinadores» del inicio', () => {
  it('se oculta con la biblioteca vacía', async () => {
    const link: Revealable = { hidden: false };
    await revealIfAny(link, library());
    expect(link.hidden).toBe(true);
  });

  it('se ve con un patrocinador', async () => {
    const link: Revealable = { hidden: true };
    await revealIfAny(link, library('Panadería Goxua'));
    expect(link.hidden).toBe(false);
  });

  it('deja de verse al quitar el último, al volver a montar el inicio', async () => {
    const store = library('Panadería Goxua');
    const first: Revealable = { hidden: true };
    await revealIfAny(first, store);
    expect(first.hidden).toBe(false);

    store.sponsors.length = 0;
    const again: Revealable = { hidden: true };
    await revealIfAny(again, store);
    expect(again.hidden).toBe(true);
  });

  it('se queda oculto si la biblioteca no se puede leer', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const link: Revealable = { hidden: false };
    await revealIfAny(link, { list: async () => Promise.reject(new Error('sin acceso')) });
    expect(link.hidden).toBe(true);
  });
});
