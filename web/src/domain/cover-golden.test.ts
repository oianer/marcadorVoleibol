// Prueba de oro (P1): la portada «Clásica» sin tocar se dibuja igual que antes de los elementos.
import { describe, expect, it } from 'vitest';
import { materializeCover } from './cover';
import golden from './cover-golden.json';
import { GOLDEN_MEASURES, GOLDEN_SOURCES } from './cover-golden.testing';
import { drawCover } from './presentation-svg';

const expected = golden as Record<string, string>;

describe.each(Object.entries(GOLDEN_MEASURES))('medida %s', (measureName, measure) => {
  it.each(Object.entries(GOLDEN_SOURCES))('%s', (name, source) => {
    const before = expected[`${name} (${measureName})`];
    expect(before).toBeDefined();
    expect(drawCover(source, measure)).toBe(before);
    // Al empezar a editarla, la portada sigue igual.
    expect(drawCover({ ...source, cover: materializeCover(source) }, measure)).toBe(before);
  });
});
