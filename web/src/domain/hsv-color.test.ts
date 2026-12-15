import { describe, expect, it } from 'vitest';
import { hexToHsv, hsvToHex, parseHex } from './hsv-color';

describe('leer un valor hexadecimal', () => {
  it.each([
    ['#1E90FF', '#1e90ff'],
    ['1e90ff', '#1e90ff'],
    ['#F0A', '#ff00aa'],
    ['abc', '#aabbcc'],
    ['  #000000 ', '#000000'],
  ])('%s se lee como %s', (text, hex) => {
    expect(parseHex(text)).toBe(hex);
  });

  it.each(['#12G', '', '#', '#1234', '#12345', '#1234567', 'rojo', '##123456'])('«%s» no es válido', (text) => {
    expect(parseHex(text)).toBeNull();
  });
});

describe('convertir entre hexadecimal y HSV', () => {
  it.each([
    ['#ff0000', { h: 0, s: 1, v: 1 }],
    ['#00ff00', { h: 120, s: 1, v: 1 }],
    ['#0000ff', { h: 240, s: 1, v: 1 }],
    ['#ffffff', { h: 0, s: 0, v: 1 }],
    ['#000000', { h: 0, s: 0, v: 0 }],
    ['#ff00ff', { h: 300, s: 1, v: 1 }],
  ])('%s es %o', (hex, hsv) => {
    expect(hexToHsv(hex)).toEqual(hsv);
    expect(hsvToHex(hsv)).toBe(hex);
  });

  it.each(['#1e90ff', '#b91c1c', '#1d4ed8', '#facc15', '#808080', '#7f1d1d', '#123456', '#fedcba'])(
    '%s vuelve igual tras pasar por HSV',
    (hex) => {
      expect(hsvToHex(hexToHsv(hex))).toBe(hex);
    },
  );

  it('ajusta los valores fuera de rango', () => {
    expect(hsvToHex({ h: 360, s: 2, v: 2 })).toBe('#ff0000');
    expect(hsvToHex({ h: -120, s: 1, v: -1 })).toBe('#000000');
    expect(hsvToHex({ h: -120, s: 1, v: 1 })).toBe('#0000ff');
  });
});
