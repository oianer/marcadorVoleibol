import { QUALITIES, type Quality } from '../services/desktop';
import type { DesktopSettings } from './desktop-settings';

/** Lo elegido en este equipo para el vídeo de un proyecto. */
export interface VideoChoice {
  /** Ruta del vídeo original. */
  readonly video: string | null;
  /** Carpeta de destino; `null`: la del vídeo. */
  readonly folder: string | null;
  readonly quality: Quality;
  /** Del resultado, sin extensión; `null`: el del partido. */
  readonly name: string | null;
}

const KEY = 'videos';
const NOTHING: VideoChoice = { video: null, folder: null, quality: 'balanced', name: null };

/** Por proyecto, en el equipo y no en el ZIP (G4). */
export class VideoSettings {
  readonly #settings: DesktopSettings;

  constructor(settings: DesktopSettings) {
    this.#settings = settings;
  }

  get(projectId: string): VideoChoice {
    const saved = this.#all[projectId];
    if (typeof saved !== 'object' || saved === null) return NOTHING;
    const { video, folder, quality, name } = saved as Record<string, unknown>;
    return {
      video: typeof video === 'string' ? video : null,
      folder: typeof folder === 'string' ? folder : null,
      quality: QUALITIES.find((known) => known === quality) ?? NOTHING.quality,
      name: typeof name === 'string' ? name : null,
    };
  }

  /** Falla si no se puede guardar, aunque vale mientras dure la sesión. */
  async set(projectId: string, change: Partial<VideoChoice>): Promise<void> {
    const choice = { ...this.get(projectId), ...change };
    await this.#settings.set(KEY, { ...this.#all, [projectId]: choice });
  }

  async delete(projectId: string): Promise<void> {
    const all = { ...this.#all };
    if (!Object.hasOwn(all, projectId)) return;
    delete all[projectId];
    await this.#settings.set(KEY, all);
  }

  get #all(): Record<string, unknown> {
    const saved = this.#settings.get(KEY);
    return typeof saved === 'object' && saved !== null ? { ...saved } : {};
  }
}

/** El nombre que hay que guardar: si es el del partido, ninguno, para que siga sus cambios (N2). */
export function chosenName(text: string, matchName: string): string | null {
  const name = text.trim().replace(/\.mp4$/i, '').trim();
  return name === '' || name === matchName.trim() ? null : name;
}
