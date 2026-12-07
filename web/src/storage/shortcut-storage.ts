import { parseShortcuts, type Shortcuts } from '../domain/shortcuts';

const KEY = 'volleyscore.shortcuts';

/** Los del navegador o, si no hay o no se pueden leer, los predeterminados. */
export function loadShortcuts(): Shortcuts {
  try {
    return parseShortcuts(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return parseShortcuts(null);
  }
}

/** Devuelve `false` si el navegador no permite guardarlos. */
export function saveShortcuts(shortcuts: Shortcuts): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(shortcuts));
    return true;
  } catch {
    return false;
  }
}
