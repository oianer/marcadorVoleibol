import { describe, expect, it } from 'vitest';
import { logoPalette } from './logo-palette';
import { image, insideShield, rgba, TRANSPARENT } from './logo-palette.testing';
import { deltaE, hexToOklab } from './oklab';
import { createProject } from './create-project';
import {
  colorsLookAlike,
  configuredPrimary,
  distinguishTeamColors,
  suggestionNotice,
  suggestTeamColors,
} from './team-color-suggestion';

const lightness = (hex: string) => hexToOklab(hex).l;

describe('colores sugeridos por el escudo', () => {
  it('rojo y amarillo: principal rojo, secundario amarillo, texto blanco', () => {
    const logo = image(128, (x, y) => {
      if (insideShield(x, y) < 0.5) return TRANSPARENT;
      return Math.abs(x - 0.5) < 0.08 ? rgba('#ffcd00') : rgba('#c8102e');
    });

    const suggestion = suggestTeamColors(logoPalette(logo), null);

    expect(suggestion).toEqual({
      colors: { primary: expect.any(String), secondary: expect.any(String), text: '#ffffff' },
      adjusted: null,
    });
    expect(deltaE(hexToOklab(suggestion!.colors.primary), hexToOklab('#c8102e'))).toBeLessThan(0.03);
    expect(deltaE(hexToOklab(suggestion!.colors.secondary), hexToOklab('#ffcd00'))).toBeLessThan(0.03);
  });

  it('blanco y negro: principal negro, secundario blanco, texto blanco', () => {
    expect(suggestTeamColors(['#000000', '#ffffff'], null)).toEqual({
      colors: { primary: '#000000', secondary: '#ffffff', text: '#ffffff' },
      adjusted: null,
    });
  });

  it('sin otro color que se distinga, el secundario es blanco o negro', () => {
    expect(suggestTeamColors(['#1d4ed8', '#2050e0'], null)?.colors).toEqual({
      primary: '#1d4ed8',
      secondary: '#ffffff',
      text: '#ffffff',
    });
    expect(suggestTeamColors(['#facc15'], null)?.colors).toEqual({
      primary: '#facc15',
      secondary: '#000000',
      text: '#000000',
    });
  });

  it('con la paleta vacía no sugiere nada', () => {
    expect(suggestTeamColors([], '#b91c1c')).toBeNull();
  });

  it('si no se parece al otro equipo, no cambia nada', () => {
    expect(suggestTeamColors(['#b91c1c', '#ffffff'], '#1d4ed8')).toEqual(
      suggestTeamColors(['#b91c1c', '#ffffff'], null),
    );
  });

  it('dos equipos rojos: el visitante pasa a blanco con el rojo de secundario', () => {
    expect(suggestTeamColors(['#c8102e', '#ffffff'], '#b91c1c')).toEqual({
      colors: { primary: '#ffffff', secondary: '#c8102e', text: '#000000' },
      adjusted: null,
    });
  });

  it('sin alternativa en el escudo: el azul se aclara hasta distinguirse del azul oscuro', () => {
    const suggestion = suggestTeamColors(['#1a2a6c'], '#1e2a5e')!;

    expect(suggestion.adjusted).toBe('lighter');
    expect(lightness(suggestion.colors.primary)).toBeGreaterThan(lightness('#1a2a6c'));
    expect(colorsLookAlike(suggestion.colors.primary, '#1e2a5e')).toBe(false);
    // Con un paso menos todavía se parecería: no se aclara de más.
    expect(lightness(suggestion.colors.primary) - lightness('#1a2a6c')).toBeLessThan(0.2);
  });

  it('si el otro es claro, se oscurece', () => {
    const suggestion = suggestTeamColors(['#fde047'], '#facc15')!;

    expect(suggestion.adjusted).toBe('darker');
    expect(colorsLookAlike(suggestion.colors.primary, '#facc15')).toBe(false);
  });

  it('el blanco contra el blanco se oscurece', () => {
    const suggestion = suggestTeamColors(['#ffffff'], '#ffffff')!;

    expect(suggestion.adjusted).toBe('darker');
    expect(colorsLookAlike(suggestion.colors.primary, '#ffffff')).toBe(false);
  });

  it('el negro contra el negro se aclara', () => {
    const suggestion = suggestTeamColors(['#000000'], '#000000')!;

    expect(suggestion.adjusted).toBe('lighter');
    expect(colorsLookAlike(suggestion.colors.primary, '#000000')).toBe(false);
  });
});

describe('diferenciar', () => {
  const visitor = { primary: '#15803d', secondary: '#ffffff', text: '#ffffff' };

  it('con escudo, usa su paleta', () => {
    expect(distinguishTeamColors(visitor, ['#15803d', '#fde047'], '#15803d').colors.primary).toBe('#fde047');
  });

  it('sin escudo, aclara u oscurece el principal y conserva el secundario', () => {
    const { colors, adjusted } = distinguishTeamColors(visitor, [], '#15803d');

    expect(adjusted).not.toBeNull();
    expect(colors.secondary).toBe('#ffffff');
    expect(colorsLookAlike(colors.primary, '#15803d')).toBe(false);
  });

  it('si ya se distinguen, no cambia', () => {
    expect(distinguishTeamColors(visitor, [], '#1d4ed8')).toEqual({ colors: visitor, adjusted: null });
  });
});

describe('colores parecidos', () => {
  it.each([
    ['#15803d', '#15803d', true],
    ['#b91c1c', '#c8102e', true],
    ['#1d4ed8', '#b91c1c', false],
    ['#000000', '#ffffff', false],
  ])('%s y %s: %s', (first, second, alike) => {
    expect(colorsLookAlike(first, second)).toBe(alike);
  });
});

describe('el otro equipo', () => {
  const { A } = createProject({ name: 'Prueba' }).teams;

  it('con los colores de partida no cuenta', () => {
    expect(configuredPrimary(A, 'A')).toBeNull();
  });

  it('con colores propios o escudo, sí', () => {
    expect(configuredPrimary({ ...A, colors: { ...A.colors, secondary: '#ffffff' } }, 'A')).toBe(A.colors.primary);
    expect(configuredPrimary({ ...A, logo: { png: new Uint8Array(), width: 1, height: 1 } }, 'A')).toBe(
      A.colors.primary,
    );
  });
});

describe('aviso', () => {
  it.each([
    [null, 'Colores tomados del escudo.'],
    ['lighter', 'Colores tomados del escudo; se ha aclarado para diferenciarlo.'],
    ['darker', 'Colores tomados del escudo; se ha oscurecido para diferenciarlo.'],
  ] as const)('%s', (adjusted, text) => {
    expect(suggestionNotice(adjusted)).toBe(text);
  });
});
