import './styles/fonts.css';
import './styles/save-warning.css';
import { createSaveWarning } from './components/save-warning';
import { APP_NAME } from './domain/app-info';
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
if (root) {
  const title = document.createElement('h1');
  title.textContent = APP_NAME;
  root.append(title);
}
