import './styles/fonts.css';
import './styles/base.css';
import './styles/scoreboard.css';
import './styles/teams.css';
import './styles/timeline.css';
import './styles/design.css';
import './styles/export.css';
import './styles/save-warning.css';
import { startApp } from './app/app';
import { createSaveWarning } from './components/save-warning';
import { ProjectStore } from './services/project-store';
import { IndexedDbProjectRepository } from './storage/project-repository';

const store = new ProjectStore(new IndexedDbProjectRepository());

// Para que el navegador no borre los proyectos si le falta espacio. Puede negarse.
void navigator.storage?.persist?.().catch(() => false);

window.addEventListener('beforeunload', (event) => {
  if (store.state.unsaved) event.preventDefault();
});

document.body.prepend(createSaveWarning(store));

const root = document.querySelector<HTMLDivElement>('#app');
if (root) startApp(root, store);
