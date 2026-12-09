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
    },
  ): Promise<PreparedVideo>;
  /** `id` es el del último preparado. Solo puede haber uno en marcha. */
  startVideo(id: string): Promise<void>;
  videoStatus(): Promise<VideoStatus>;
  cancelVideo(): Promise<void>;
  openResultFolder(): Promise<void>;
  openLog(): Promise<void>;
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
  prepare_video(
    id: string,
    base64: string,
    video: string,
    folder: string,
    quality: string,
    name: string | null,
  ): Promise<PreparedVideo>;
  start_video(id: string): Promise<void>;
  video_status(): Promise<VideoStatus>;
  cancel_video(): Promise<void>;
  open_result_folder(): Promise<void>;
  open_log(): Promise<void>;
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
    prepareVideo: async (projectId, zip, { video, folder, quality, name }) =>
      api.prepare_video(projectId, await encode(zip), video, folder, quality, name),
    startVideo: (id) => api.start_video(id),
    videoStatus: () => api.video_status(),
    cancelVideo: () => api.cancel_video(),
    openResultFolder: () => api.open_result_folder(),
    openLog: () => api.open_log(),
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
