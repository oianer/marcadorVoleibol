// El reproductor (G7): un solo `<video>` que las vistas se van pasando, y así conserva el momento
// al cambiar de sección.
import type { Milliseconds } from '../domain/project';
import type { VideoSettings } from '../storage/video-settings';
import type { Desktop } from './desktop';

export type PlayerStatus = 'none' | 'loading' | 'ready' | 'missing' | 'unplayable';

export class VideoPlayer {
  readonly media: HTMLVideoElement;
  readonly #desktop: Pick<Desktop, 'playVideo' | 'chooseVideo'>;
  readonly #videos: Pick<VideoSettings, 'get' | 'set'>;
  readonly #listeners = new Set<() => void>();
  /** Dónde se quedó cada proyecto al abrir otro. */
  readonly #positions = new Map<string, { readonly path: string; readonly seconds: number }>();
  #projectId: string | null = null;
  #path: string | null = null;
  #status: PlayerStatus = 'none';
  #loads = 0;

  constructor(
    desktop: Pick<Desktop, 'playVideo' | 'chooseVideo'>,
    videos: Pick<VideoSettings, 'get' | 'set'>,
    media: HTMLVideoElement = document.createElement('video'),
  ) {
    this.#desktop = desktop;
    this.#videos = videos;
    this.media = media;
    media.preload = 'auto';
    media.playsInline = true;
    media.addEventListener('loadedmetadata', () => this.#loaded());
    media.addEventListener('error', () => {
      if (this.#status === 'loading' || this.#status === 'ready') this.#setStatus('unplayable');
    });
  }

  get status(): PlayerStatus {
    return this.#status;
  }

  /** El momento en que está, en milisegundos; `null` si no hay un vídeo abierto. */
  get timeMs(): Milliseconds | null {
    return this.#status === 'ready' ? Math.round(this.media.currentTime * 1000) : null;
  }

  get durationMs(): Milliseconds | null {
    const { duration } = this.media;
    return this.#status === 'ready' && Number.isFinite(duration) ? Math.round(duration * 1000) : null;
  }

  /** Avisa cada vez que cambia el estado. Devuelve la función que cancela la suscripción. */
  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /** Abre el vídeo del proyecto, si no es el que ya está abierto. */
  async open(projectId: string): Promise<void> {
    const path = this.#videos.get(projectId).video;
    const same = projectId === this.#projectId && path === this.#path;
    // Uno que no estaba puede haber vuelto.
    if (same && this.#status !== 'missing') return;
    this.#rememberPosition();
    this.#projectId = projectId;
    this.#path = path;
    const loading = ++this.#loads;
    this.media.pause();
    this.media.removeAttribute('src');
    this.media.load();
    this.#setStatus(path ? 'loading' : 'none');
    if (!path) return;

    let url: string | null;
    try {
      url = await this.#desktop.playVideo(path);
    } catch (error) {
      console.error('No se ha podido abrir el vídeo', error);
      if (loading === this.#loads) this.#setStatus('unplayable');
      return;
    }
    // Mientras tanto se ha podido abrir otro.
    if (loading !== this.#loads) return;
    if (url === null) this.#setStatus('missing');
    else this.media.src = url;
  }

  /** Pregunta por otro vídeo para el proyecto abierto. Falla si no se puede elegir o recordar. */
  async choose(): Promise<void> {
    const projectId = this.#projectId;
    if (projectId === null) return;
    const chosen = await this.#desktop.chooseVideo(this.#videos.get(projectId).video);
    if (chosen === null || projectId !== this.#projectId) return;
    const saved = this.#videos.set(projectId, { video: chosen });
    // Aunque no se pueda guardar, vale mientras dure la sesión.
    await this.open(projectId);
    await saved;
  }

  toggle(): void {
    if (this.#status !== 'ready') return;
    // Puede rechazarse si se pausa antes de empezar.
    if (this.media.paused) void this.media.play()?.catch(() => undefined);
    else this.media.pause();
  }

  seek(timeMs: Milliseconds): void {
    const duration = this.durationMs;
    if (this.#status !== 'ready') return;
    this.media.currentTime = Math.max(0, Math.min(timeMs, duration ?? timeMs)) / 1000;
  }

  skip(deltaMs: Milliseconds): void {
    const now = this.timeMs;
    if (now !== null) this.seek(now + deltaMs);
  }

  #rememberPosition(): void {
    if (this.#status !== 'ready' || this.#projectId === null || this.#path === null) return;
    this.#positions.set(this.#projectId, { path: this.#path, seconds: this.media.currentTime });
  }

  #loaded(): void {
    if (this.#status !== 'loading') return;
    // Un códec de imagen que no se admite puede dejar solo el sonido.
    if (!this.media.videoWidth) return this.#setStatus('unplayable');
    const saved = this.#positions.get(this.#projectId!);
    if (saved?.path === this.#path) this.media.currentTime = saved.seconds;
    this.#setStatus('ready');
  }

  #setStatus(status: PlayerStatus): void {
    this.#status = status;
    for (const listener of [...this.#listeners]) listener();
  }
}
