import { describe, expect, it } from 'vitest';
import { parseLiveReference } from './live-cloud';

const code = { kind: 'code', code: 'K7M3QX' };

describe('importar por código o enlace', () => {
  it.each(['K7M3QX', ' k7m3qx ', 'k7m-3qx'])('reconoce el código «%s»', (text) => {
    expect(parseLiveReference(text)).toEqual(code);
  });

  it.each([
    'https://marcador.rotamos.es/v/K7M3QX',
    'https://marcador.rotamos.es/#/ver/K7M3QX',
    'marcador.rotamos.es/V/k7m3qx/',
    'http://localhost:5173/#/ver/K7M3QX?x=1',
    'Sigue el partido: https://marcador.rotamos.es/v/K7M3QX.',
  ])('saca el código del enlace para seguir «%s»', (text) => {
    expect(parseLiveReference(text)).toEqual(code);
  });

  it('el enlace para anotar no sirve', () => {
    const link =
      'https://marcador.rotamos.es/#/anotar/0b9d7c2e-5a1f-4a0e-9a3b-2c5d6e7f8a9b?k=abcdefghijklmnopqrstuv';
    expect(parseLiveReference(link)).toEqual({ kind: 'edit-link' });
  });

  it.each([
    '',
    'partido',
    'K7M3Q',
    'K7M3Q0',
    'https://marcador.rotamos.es/',
    'https://marcador.rotamos.es/v/K7M3QXZ',
  ])('rechaza «%s»', (text) => {
    expect(parseLiveReference(text)).toEqual({ kind: 'invalid' });
  });
});
