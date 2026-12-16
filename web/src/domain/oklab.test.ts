import { describe, expect, it } from 'vitest';
import { chroma, deltaE, hexToOklab, oklabToHex } from './oklab';

describe('OKLab', () => {
  // Valores de referencia de Björn Ottosson y de CSS Color 4.
  it.each([
    ['#ffffff', 1, 0, 0],
    ['#000000', 0, 0, 0],
    ['#ff0000', 0.62796, 0.22486, 0.12585],
    ['#00ff00', 0.86644, -0.23389, 0.1795],
    ['#0000ff', 0.45201, -0.03246, -0.31153],
  ])('%s', (hex, l, a, b) => {
    const color = hexToOklab(hex);
    expect(color.l).toBeCloseTo(l, 4);
    expect(color.a).toBeCloseTo(a, 4);
    expect(color.b).toBeCloseTo(b, 4);
  });

  it.each(['#1d4ed8', '#b91c1c', '#f59e0b', '#0f172a', '#ffffff', '#000000', '#7f7f7f'])(
    '%s va y vuelve sin cambiar',
    (hex) => {
      expect(oklabToHex(hexToOklab(hex))).toBe(hex);
    },
  );

  it('acepta #rgb y toma como negro lo que no es un color', () => {
    expect(hexToOklab('#f00')).toEqual(hexToOklab('#ff0000'));
    expect(hexToOklab('rojo')).toEqual(hexToOklab('#000000'));
  });

  it('recorta a sRGB lo que queda fuera', () => {
    expect(oklabToHex({ l: 1.2, a: 0, b: 0 })).toBe('#ffffff');
    expect(oklabToHex({ l: 0.5, a: 0.5, b: 0 })).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('ΔE de blanco a negro es 1 y de un color a sí mismo, 0', () => {
    expect(deltaE(hexToOklab('#ffffff'), hexToOklab('#000000'))).toBeCloseTo(1, 4);
    expect(deltaE(hexToOklab('#b91c1c'), hexToOklab('#b91c1c'))).toBe(0);
  });

  it('los grises no tienen croma', () => {
    expect(chroma(hexToOklab('#808080'))).toBeLessThan(1e-4);
    expect(chroma(hexToOklab('#ff0000'))).toBeGreaterThan(0.2);
  });
});
