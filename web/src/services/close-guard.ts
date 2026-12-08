import type { ProjectStore } from './project-store';

/** Más no se espera: si el disco no responde, se pregunta. */
const MAX_WAIT_MS = 5000;

/** Qué hacer cuando se quiere cerrar la ventana: guardar lo pendiente y, si no se puede, preguntar. */
export function createCloseGuard(
  store: Pick<ProjectStore, 'state' | 'flush'>,
  confirmLoss: () => Promise<boolean>,
  close: () => Promise<void>,
): () => Promise<void> {
  let asking = false;
  return async () => {
    if (asking) return;
    asking = true;
    try {
      const timeout = new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS));
      if (store.state.unsaved) await Promise.race([store.flush(), timeout]);
      if (!store.state.unsaved || (await confirmLoss())) await close();
    } finally {
      asking = false;
    }
  };
}
