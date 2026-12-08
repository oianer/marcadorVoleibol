import './styles/fonts.css';
import './styles/base.css';
import './styles/scoreboard.css';
import './styles/teams.css';
import './styles/timeline.css';
import './styles/design.css';
import './styles/export.css';
import './styles/save-warning.css';
import { startApp } from './app/app';
import { confirmDialog } from './components/confirm-dialog';
import { createSaveWarning } from './components/save-warning';
import { createCloseGuard } from './services/close-guard';
import { connectDesktop } from './services/desktop';
import { ProjectStore } from './services/project-store';
import { DesktopProjectRepository } from './storage/desktop-project-repository';
import { IndexedDbProjectRepository } from './storage/project-repository';
import { browserShortcuts, desktopShortcuts } from './storage/shortcut-storage';

async function start(): Promise<void> {
  const desktop = await connectDesktop();
  const store = new ProjectStore(
    desktop ? new DesktopProjectRepository(desktop) : new IndexedDbProjectRepository(),
  );
  const shortcuts = desktop ? await desktopShortcuts(desktop) : browserShortcuts;

  if (desktop) {
    const guard = createCloseGuard(
      store,
      () => confirmDialog('Hay cambios sin guardar. Si cierras, se perderán.', 'Cerrar sin guardar'),
      () => desktop.closeWindow(),
    );
    await desktop.onClose(() => void guard());
    // Soltar un archivo en la ventana lo abriría en lugar de la aplicación.
    for (const type of ['dragover', 'drop']) {
      window.addEventListener(type, (event) => event.preventDefault());
    }
  } else {
    // Para que el navegador no borre los proyectos si le falta espacio. Puede negarse.
    void navigator.storage?.persist?.().catch(() => false);
    window.addEventListener('beforeunload', (event) => {
      if (store.state.unsaved) event.preventDefault();
    });
  }

  document.body.prepend(createSaveWarning(store));
  const root = document.querySelector<HTMLDivElement>('#app');
  if (root) startApp(root, store, { desktop, shortcuts });
}

void start();
