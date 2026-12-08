import { parseShortcuts, type Shortcuts } from '../domain/shortcuts';
import type { Desktop } from '../services/desktop';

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

/** En el `settings.json` de la aplicación de Windows (G4), sin tocar lo demás que contenga. */
export async function desktopShortcuts(desktop: Desktop): Promise<ShortcutStorage> {
  let settings = await readSettings(desktop);
  return {
    load: () => parseShortcuts(settings.shortcuts),
    async save(shortcuts) {
      settings = { ...settings, shortcuts };
      try {
        await desktop.saveSettings(JSON.stringify(settings));
        return true;
      } catch (error) {
        console.error('No se han podido guardar los atajos', error);
        return false;
      }
    },
  };
}

async function readSettings(desktop: Desktop): Promise<Readonly<Record<string, unknown>>> {
  try {
    const settings: unknown = JSON.parse((await desktop.readSettings()) ?? '{}');
    if (typeof settings === 'object' && settings !== null) return { ...settings };
  } catch (error) {
    console.error('No se pueden leer las preferencias', error);
  }
  return {};
}
