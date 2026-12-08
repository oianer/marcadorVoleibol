// Puente con Python en la aplicación de Windows (G3): lo único que conoce `pywebview`. Al otro lado
// está `renderer/src/volleyscore_renderer/bridge.py`.
import { toBase64 } from './base64';

export interface StoredProject {
  readonly id: string;
  /** `null` si no se ha podido leer el archivo. */
  readonly content: string | null;
}

/** Cada operación falla si no se puede completar. */
export interface Desktop {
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
  /** Abre la ventana que genera el vídeo. */
  openGenerator(): Promise<void>;
  /** A partir de ahora, al cerrar la ventana se llama a `ask`, que decide si se cierra. */
  onClose(ask: () => void): Promise<void>;
  closeWindow(): Promise<void>;
}

/** Las funciones de Python. */
export interface PythonApi {
  list_projects(): Promise<StoredProject[]>;
  read_project(id: string): Promise<string | null>;
  save_project(id: string, content: string): Promise<void>;
  delete_project(id: string): Promise<void>;
  read_settings(): Promise<string | null>;
  save_settings(content: string): Promise<void>;
  save_zip(name: string, base64: string): Promise<string | null>;
  open_generator(): Promise<void>;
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
    listProjects: () => api.list_projects(),
    readProject: (id) => api.read_project(id),
    saveProject: (id, content) => api.save_project(id, content),
    deleteProject: (id) => api.delete_project(id),
    readSettings: () => api.read_settings(),
    saveSettings: (content) => api.save_settings(content),
    saveZip: async (name, zip) =>
      api.save_zip(name, toBase64(new Uint8Array(await zip.arrayBuffer()))),
    openGenerator: () => api.open_generator(),
    onClose: (ask) => {
      window.addEventListener('volleyscore-close', ask);
      return api.page_ready();
    },
    closeWindow: () => api.close_window(),
  };
}
