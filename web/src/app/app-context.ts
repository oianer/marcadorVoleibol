import type { Desktop } from '../services/desktop';
import type { ShortcutStorage } from '../storage/shortcut-storage';

/** Lo que cambia según dónde se ejecute la interfaz. */
export interface AppContext {
  /** `null` en un navegador. */
  readonly desktop: Desktop | null;
  readonly shortcuts: ShortcutStorage;
}
