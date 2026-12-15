// Puente con Python en la aplicación de Windows (G3): lo único que conoce `pywebview`. Al otro lado
// está `renderer/src/volleyscore_renderer/bridge.py`.
import { toBase64 } from './base64';

export interface StoredProject {
  readonly id: string;
  /** `null` si no se ha podido leer el archivo. */
  readonly content: string | null;
}

export const QUALITIES = ['fast', 'balanced', 'high'] as const;
export type Quality = (typeof QUALITIES)[number];

/** Con peso máximo: `fast`, una pasada («Rápido»); `slow`, analiza antes («Lento»). */
export const LIMIT_MODES = ['fast', 'slow'] as const;
export type LimitMode = (typeof LIMIT_MODES)[number];

export interface VideoCheck {
  /** Si el archivo está donde estaba. */
  readonly found: boolean;
  readonly name: string;
  readonly folder: string;
  /** `null`, como los dos siguientes, si no se puede leer. */
  readonly width: number | null;
  readonly height: number | null;
  readonly durationMs: number | null;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

export interface PreparedVideo {
  /** Para empezar; `null` si hay errores. */
  readonly id: string | null;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
  /** Solo con peso máximo; `null` si no se ha podido leer el vídeo. */
  readonly limit?: SizeLimitEstimate | null;
}

/** Cuánto se notará: `good`, sin pérdida apreciable; `some`, se nota algo; `poor`, se verá bastante peor. */
export type LossLevel = 'good' | 'some' | 'poor';

/** Una resolución del resultado con un peso máximo. */
export interface SizeLimitOption {
  readonly width: number;
  readonly height: number;
  /** `null` para la del vídeo. */
  readonly shortSide: number | null;
  readonly level: LossLevel;
  readonly estimatedBytes: number;
}

/** Lo que pasará con un peso máximo, calculado en Python. */
export interface SizeLimitEstimate extends SizeLimitOption {
  /** Cabe al menos el audio; si no, el mínimo es `minimumBytes`. */
  readonly fits: boolean;
  readonly minimumBytes: number;
  /** Es más de lo que necesita la calidad Alta: pesará menos. */
  readonly unneeded: boolean;
  /** No se sabe cuánto ocupa el audio: la estimación es aproximada. */
  readonly approximate: boolean;
  /** Resolución menor propuesta cuando se vería bastante peor. */
  readonly proposal: SizeLimitOption | null;
  /** Si se vería bastante peor y no hay propuesta: lo que haría falta para que solo se note algo. */
  readonly neededBytes: number | null;
}

export interface SizeLimitCheck {
  readonly errors: readonly string[];
  readonly limit: SizeLimitEstimate | null;
}

interface VideoJob {
  readonly projectId: string;
  /** Del archivo; al terminar, aquel con el que se ha guardado. */
  readonly name: string;
}

export interface RunningVideo extends VideoJob {
  readonly state: 'running';
  readonly cancelling: boolean;
  /** `null`, como los dos siguientes, si aún no se sabe. */
  readonly phase: string | null;
  /** De 0 a 1. */
  readonly fraction: number | null;
  readonly remainingSeconds: number | null;
}

/** El vídeo que se está generando o el último. */
export type VideoStatus =
  | { readonly state: 'idle' }
  | RunningVideo
  | (VideoJob & { readonly state: 'cancelled' })
  | (VideoJob & { readonly state: 'failed'; readonly error: string })
  | (VideoJob & {
      readonly state: 'done';
      readonly path: string;
      readonly notices: readonly string[];
    });

export interface AppInfo {
  readonly version: string;
  /** `AAAA-MM-DD`, la del commit del que se empaquetó; `null` si no se ha empaquetado. */
  readonly date: string | null;
}

/** Cada operación falla si no se puede completar. */
export interface Desktop {
  appInfo(): Promise<AppInfo>;
  listProjects(): Promise<readonly StoredProject[]>;
  /** `null` si no existe. */
  readProject(id: string): Promise<string | null>;
  saveProject(id: string, content: string): Promise<void>;
  deleteProject(id: string): Promise<void>;
  /** `null` si aún no hay. */
  readSettings(): Promise<string | null>;
  saveSettings(content: string): Promise<void>;
  /** Pregunta dónde guardarlo. Devuelve la ruta, o `null` si se cancela. */
  saveZip(name: string, zip: Blob): Promise<string | null>;
  /** Pregunta por un vídeo, empezando junto al actual. Devuelve la ruta, o `null` si se cancela. */
  chooseVideo(current: string | null): Promise<string | null>;
  chooseFolder(current: string | null): Promise<string | null>;
  checkVideo(path: string): Promise<VideoCheck>;
  /** Dirección desde la que reproducirlo, o `null` si no está. Solo se sirve el último pedido. */
  playVideo(path: string): Promise<string | null>;
  /** `zip` es el proyecto exportado: lo que se edite después no cuenta (G5). */
  prepareVideo(
    projectId: string,
    zip: Blob,
    options: {
      readonly video: string;
      readonly folder: string;
      readonly quality: Quality;
      /** `null`: el del partido. */
      readonly name: string | null;
      /** Peso máximo en bytes; `null`: sin máximo, con la calidad elegida. */
      readonly maxBytes: number | null;
      readonly mode: LimitMode;
      /** Lado corto aceptado para bajar la resolución; `null`: la del vídeo. */
      readonly shortSide: number | null;
    },
  ): Promise<PreparedVideo>;
  /** Cuánto se notará un peso máximo y qué pesará; `introMs`, lo que duran las pantallas de presentación. */
  estimateLimit(
    video: string,
    maxBytes: number,
    mode: LimitMode,
    introMs: number,
  ): Promise<SizeLimitCheck>;
  /** `id` es el del último preparado. Solo puede haber uno en marcha. */
  startVideo(id: string): Promise<void>;
  videoStatus(): Promise<VideoStatus>;
  cancelVideo(): Promise<void>;
  openResultFolder(): Promise<void>;
  /** A partir de ahora, al cerrar la ventana se llama a `ask`, que decide si se cierra. */
  onClose(ask: () => void): Promise<void>;
  closeWindow(): Promise<void>;
}

/** Las funciones de Python. */
export interface PythonApi {
  app_info(): Promise<AppInfo>;
  list_projects(): Promise<StoredProject[]>;
  read_project(id: string): Promise<string | null>;
  save_project(id: string, content: string): Promise<void>;
  delete_project(id: string): Promise<void>;
  read_settings(): Promise<string | null>;
  save_settings(content: string): Promise<void>;
  save_zip(name: string, base64: string): Promise<string | null>;
  choose_video(current: string | null): Promise<string | null>;
  choose_folder(current: string | null): Promise<string | null>;
  check_video(path: string): Promise<VideoCheck>;
  play_video(path: string): Promise<string | null>;
  estimate_limit(
    video: string,
    max_bytes: number,
    mode: LimitMode,
    intro_ms: number,
  ): Promise<SizeLimitCheck>;
  prepare_video(
    id: string,
    base64: string,
    video: string,
    folder: string,
    quality: string,
    name: string | null,
    max_bytes: number | null,
    mode: LimitMode,
    short_side: number | null,
  ): Promise<PreparedVideo>;
  /** La cola de vídeos; la interfaz la usará en el grupo 2 de `cola-de-videos`. */
  enqueue_video(id: string): Promise<number>;
  video_queue(): Promise<unknown>;
  /** `null`: el que esté en marcha. */
  cancel_video(job_id: string | null): Promise<boolean>;
  move_video(job_id: string, offset: -1 | 1): Promise<boolean>;
  remove_video(job_id: string): Promise<boolean>;
  resume_videos(): Promise<void>;
  open_video_folder(job_id: string): Promise<void>;
  start_video(id: string): Promise<void>;
  video_status(): Promise<VideoStatus>;
  open_result_folder(): Promise<void>;
  page_ready(): Promise<void>;
  close_window(): Promise<void>;
}

declare global {
  interface Window {
    pywebview?: { readonly api?: Partial<PythonApi> };
  }
}

/** `null` en un navegador. */
export async function connectDesktop(): Promise<Desktop | null> {
  if (!new URLSearchParams(location.search).has('desktop')) return null;
  if (!window.pywebview?.api?.close_window) {
    await new Promise((resolve) => {
      window.addEventListener('pywebviewready', resolve, { once: true });
    });
  }
  return createDesktop(window.pywebview!.api as PythonApi);
}

export function createDesktop(api: PythonApi): Desktop {
  return {
    appInfo: () => api.app_info(),
    listProjects: () => api.list_projects(),
    readProject: (id) => api.read_project(id),
    saveProject: (id, content) => api.save_project(id, content),
    deleteProject: (id) => api.delete_project(id),
    readSettings: () => api.read_settings(),
    saveSettings: (content) => api.save_settings(content),
    saveZip: async (name, zip) => api.save_zip(name, await encode(zip)),
    chooseVideo: (current) => api.choose_video(current),
    chooseFolder: (current) => api.choose_folder(current),
    checkVideo: (path) => api.check_video(path),
    playVideo: (path) => api.play_video(path),
    estimateLimit: (video, maxBytes, mode, introMs) =>
      api.estimate_limit(video, maxBytes, mode, introMs),
    prepareVideo: async (
      projectId,
      zip,
      { video, folder, quality, name, maxBytes, mode, shortSide },
    ) =>
      api.prepare_video(
        projectId,
        await encode(zip),
        video,
        folder,
        quality,
        name,
        maxBytes,
        mode,
        shortSide,
      ),
    startVideo: (id) => api.start_video(id),
    videoStatus: () => api.video_status(),
    cancelVideo: async () => {
      await api.cancel_video(null);
    },
    openResultFolder: () => api.open_result_folder(),
    onClose: (ask) => {
      window.addEventListener('volleyscore-close', ask);
      return api.page_ready();
    },
    closeWindow: () => api.close_window(),
  };
}

async function encode(blob: Blob): Promise<string> {
  return toBase64(new Uint8Array(await blob.arrayBuffer()));
}
