import type { Desktop } from '../services/desktop';
import type { VideoPlayer } from '../services/video-player';
import type { ShortcutStorage } from '../storage/shortcut-storage';
import type { VideoSettings } from '../storage/video-settings';

/** Lo que cambia según dónde se ejecute la interfaz. */
export interface AppContext {
  /** `null` en un navegador. */
  readonly desktop: Desktop | null;
  readonly shortcuts: ShortcutStorage;
  /** `null` en un navegador. */
  readonly videos: VideoSettings | null;
  /** `null` en un navegador. */
  readonly player: VideoPlayer | null;
}
