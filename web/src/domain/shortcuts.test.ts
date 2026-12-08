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

  it('usa Q y W para los tiempos muertos', () => {
    expect(findAction(DEFAULT_SHORTCUTS, 'q')).toBe('timeoutA');
    expect(findAction(DEFAULT_SHORTCUTS, 'W')).toBe('timeoutB');
  });

  const { timeoutA, timeoutB, ...before } = DEFAULT_SHORTCUTS;

  it('añade Q y W a los guardados antes de que existieran', () => {
    expect(parseShortcuts({ ...before, pointA: 'l' })).toEqual({
      ...before,
      pointA: 'l',
      timeoutA,
      timeoutB,
    });
  });

  it('deja sin tecla el tiempo muerto si la suya ya era de otra acción', () => {
    const parsed = parseShortcuts({ ...before, serve: 'q' });
    expect(parsed).toEqual({ ...before, serve: 'q', timeoutA: '', timeoutB });
    expect(findAction(parsed, 'q')).toBe('serve');
    // Y así se vuelve a leer una vez guardados.
    expect(parseShortcuts(parsed)).toEqual(parsed);
    expect(assignShortcut(parsed, 'timeoutA', 't').ok).toBe(true);
    expect(assignShortcut(parsed, 'timeoutA', 'q')).toMatchObject({
      ok: false,
      error: expect.stringContaining('Cambiar saque'),
    });
  });

  it('no admite sin tecla las demás acciones', () => {
    expect(parseShortcuts({ ...DEFAULT_SHORTCUTS, pointA: '' })).toBe(DEFAULT_SHORTCUTS);
  });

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
