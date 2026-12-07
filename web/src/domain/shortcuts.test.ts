import { describe, expect, it } from 'vitest';
import { assignShortcut, DEFAULT_SHORTCUTS, findAction, parseShortcuts } from './shortcuts';

describe('atajos', () => {
  it('encuentra la acción aunque estén activas las mayúsculas', () => {
    expect(findAction(DEFAULT_SHORTCUTS, 'B')).toBe('pointB');
    expect(findAction(DEFAULT_SHORTCUTS, 'x')).toBeNull();
  });

  it('asigna una tecla libre, o la misma que ya tenía', () => {
    const result = assignShortcut(DEFAULT_SHORTCUTS, 'pointA', 'L');
    expect(result).toEqual({ ok: true, shortcuts: { ...DEFAULT_SHORTCUTS, pointA: 'l' } });
    expect(assignShortcut(DEFAULT_SHORTCUTS, 'pointA', 'a').ok).toBe(true);
  });

  it('rechaza una tecla usada por otra acción y dice cuál', () => {
    const result = assignShortcut(DEFAULT_SHORTCUTS, 'pointA', 'Z');
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining('Deshacer') });
  });

  it.each(['0', '9', ':', '.', ','])('rechaza «%s», necesaria para escribir tiempos', (key) => {
    const result = assignShortcut(DEFAULT_SHORTCUTS, 'pointA', key);
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining('tiempos') });
  });

  it.each([' ', 'Enter', 'Tab', 'Backspace', 'ArrowLeft', 'Dead', 'F5'])(
    'rechaza «%s»',
    (key) => {
      expect(assignShortcut(DEFAULT_SHORTCUTS, 'pointA', key).ok).toBe(false);
    },
  );

  it('recupera los guardados', () => {
    const saved = { ...DEFAULT_SHORTCUTS, pointA: 'b', pointB: 'a' };
    expect(parseShortcuts(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
  });

  it.each([null, 'a', {}, { ...DEFAULT_SHORTCUTS, undo: 'a' }, { ...DEFAULT_SHORTCUTS, undo: 1 }])(
    'usa los predeterminados si los guardados no son válidos (%j)',
    (data) => {
      expect(parseShortcuts(data)).toBe(DEFAULT_SHORTCUTS);
    },
  );
});
