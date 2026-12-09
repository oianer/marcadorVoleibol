import { describe, expect, it } from 'vitest';
import { readableTextColor } from './readable-color';

describe('color de texto legible', () => {
  it.each([
    ['#ffffff', '#000000'],
    ['#f59e0b', '#000000'],
    ['#facc15', '#000000'],
    ['#000000', '#ffffff'],
    ['#1d4ed8', '#ffffff'],
    ['#b91c1c', '#ffffff'],
    ['#0f172a', '#ffffff'],
  ])('sobre %s se usa %s', (background, text) => {
    expect(readableTextColor(background)).toBe(text);
  });

  it('con un color que no es #rrggbb usa blanco', () => {
    expect(readableTextColor('rojo')).toBe('#ffffff');
  });
});
