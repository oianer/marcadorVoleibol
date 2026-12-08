import { parseShortcuts, type Shortcuts } from '../domain/shortcuts';
import type { DesktopSettings } from './desktop-settings';

const KEY = 'volleyscore.shortcuts';

export interface ShortcutStorage {
  /** Los guardados o, si no hay o no se pueden leer, los predeterminados. */
  load(): Shortcuts;
  /** Devuelve `false` si no se pueden guardar. */
  save(shortcuts: Shortcuts): Promise<boolean>;
}

/** En el navegador. */
export const browserShortcuts: ShortcutStorage = {
  load() {
    try {
      return parseShortcuts(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
    } catch {
      return parseShortcuts(null);
    }
  },
  async save(shortcuts) {
    try {
      localStorage.setItem(KEY, JSON.stringify(shortcuts));
      return true;
    } catch {
      return false;
    }
  },
};

/** En la aplicación de Windows. */
export function desktopShortcuts(settings: DesktopSettings): ShortcutStorage {
  return {
    load: () => parseShortcuts(settings.get('shortcuts')),
    async save(shortcuts) {
      try {
        await settings.set('shortcuts', shortcuts);
        return true;
      } catch (error) {
        console.error('No se han podido guardar los atajos', error);
        return false;
      }
    },
  };
}
