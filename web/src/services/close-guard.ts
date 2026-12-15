import type { ProjectStore } from './project-store';

/** Más no se espera: si el disco no responde, se pregunta. */
const MAX_WAIT_MS = 5000;

/** Qué hacer cuando se quiere cerrar la ventana: guardar lo pendiente y preguntar si se va a perder algo. */
export function createCloseGuard(
  store: Pick<ProjectStore, 'state' | 'flush'>,
  confirmLoss: () => Promise<boolean>,
  /** Cuántos vídeos se pararían al cerrar. */
  pendingVideos: () => Promise<number>,
  /** Si se cierra, se paran y se reanudan al volver a abrir (C6). */
  confirmCancel: (videos: number) => Promise<boolean>,
  close: () => Promise<void>,
): () => Promise<void> {
  let asking = false;
  return async () => {
    if (asking) return;
    asking = true;
    try {
      const timeout = new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS));
      if (store.state.unsaved) await Promise.race([store.flush(), timeout]);
      if (store.state.unsaved && !(await confirmLoss())) return;
      // Si no se sabe, que al menos se pueda cerrar.
      const videos = await pendingVideos().catch(() => 0);
      if (videos > 0 && !(await confirmCancel(videos))) return;
      await close();
    } finally {
      asking = false;
    }
  };
}
