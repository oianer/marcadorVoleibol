import type { ProjectStore } from '../services/project-store';

/** Aviso que aparece mientras no se puedan guardar los cambios. */
export function createSaveWarning(store: ProjectStore): HTMLElement {
  const warning = document.createElement('div');
  warning.className = 'save-warning';
  warning.setAttribute('role', 'alert');

  const text = document.createElement('p');
  text.textContent =
    'No se han podido guardar los últimos cambios en este navegador. ' +
    'Exporta el proyecto para no perderlos.';
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = 'Reintentar';
  retry.addEventListener('click', () => void store.flush());

  const render = () => {
    if (store.state.saveFailed === warning.hasChildNodes()) return;
    // Se inserta el contenido al fallar para que los lectores de pantalla lo anuncien.
    warning.replaceChildren(...(store.state.saveFailed ? [text, retry] : []));
  };
  store.subscribe(render);
  render();
  return warning;
}
