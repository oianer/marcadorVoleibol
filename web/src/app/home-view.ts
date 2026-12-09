import { choiceDialog } from '../components/choice-dialog';
import { confirmDialog } from '../components/confirm-dialog';
import { element } from '../components/element';
import { field } from '../components/field';
import { createImportForm } from '../components/import-form';
import { createLiveImportForm } from '../components/live-import-form';
import { createProject } from '../domain/create-project';
import { APP_VERSION, PUBLISHED_WEB_URL, versionLabel } from '../domain/app-info';
import { duplicateProject } from '../domain/duplicate-project';
import type { Project } from '../domain/project';
import { timelineProblems } from '../domain/timeline';
import { LiveCloudClient } from '../services/live-cloud-client';
import type { ProjectStore } from '../services/project-store';
import { saveCopy } from '../services/save-copy';
import type { AppContext } from './app-context';
import { createLiveHome } from './live-home';
import { projectHash } from './routes';

const NAME_REQUIRED = 'El nombre del partido es obligatorio.';

/** Pantalla de inicio: crear un proyecto y gestionar los guardados. */
export function createHomeView(
  store: ProjectStore,
  signal: AbortSignal,
  { desktop, videos, live }: AppContext,
): HTMLElement {
  const list = element('section', { ariaLabel: 'Proyectos guardados' });
  const status = element('p', { className: 'error', role: 'alert' });

  const saved = element('p', { className: 'muted', role: 'status' });

  const refresh = async () => {
    try {
      const projects = await store.list();
      list.replaceChildren(...store.unreadable.map(unreadableNotice), projectList(projects));
    } catch (error) {
      console.error('No se han podido leer los proyectos', error);
      status.textContent = 'No se han podido leer los proyectos guardados.';
    }
  };

  const unreadableNotice = (id: string): HTMLElement =>
    element(
      'p',
      { className: 'error' },
      `El proyecto guardado en «${id}.json» está dañado o es de una versión posterior y no se puede ` +
        'abrir. No se ha borrado. Si tienes una copia en ZIP, puedes importarla.',
    );

  const projectList = (projects: Project[]): HTMLElement =>
    projects.length === 0
      ? element('p', { className: 'empty' }, 'Todavía no hay proyectos. Crea el primero.')
      : element('ul', { className: 'project-list' }, ...projects.map(projectItem));

  const projectItem = (project: Project): HTMLElement => {
    const { name, date, competition, category } = project.match;

    const duplicate = element('button', { type: 'button' }, 'Duplicar');
    duplicate.addEventListener('click', () => {
      duplicate.disabled = true;
      // Si el guardado falla, la copia sigue en la lista y lo avisa el aviso de guardado.
      void store.add(duplicateProject(project)).then(refresh);
    });

    const copy = element('button', { type: 'button' }, 'Exportar ZIP');
    copy.addEventListener('click', async () => {
      copy.disabled = true;
      status.textContent = '';
      saved.textContent = '';
      try {
        const path = (await confirmIncomplete(project)) ? await saveCopy(project, desktop) : null;
        if (path !== null) saved.textContent = `Se ha guardado «${path}».`;
      } catch (error) {
        console.error('No se ha podido exportar el proyecto', error);
        status.textContent = `No se ha podido exportar «${name}».`;
      }
      copy.disabled = false;
    });

    const remove = element('button', { type: 'button', className: 'danger' }, 'Eliminar');
    remove.addEventListener('click', async () => {
      const confirmed = await confirmDialog(
        `¿Eliminar el proyecto «${name}»? No se puede deshacer.`,
        'Eliminar',
      );
      if (!confirmed) return;
      status.textContent = '';
      try {
        await store.delete(project.id);
        // Da igual si falla: solo ocupa sitio.
        void videos?.delete(project.id).catch(() => {});
      } catch (error) {
        console.error('No se ha podido eliminar el proyecto', error);
        status.textContent = `No se ha podido eliminar «${name}».`;
      }
      await refresh();
    });

    const details = [formatDate(date), competition, category].filter(Boolean).join(' · ');
    return element(
      'li',
      { className: 'card' },
      element('h3', {}, name),
      ...(details ? [element('p', { className: 'muted' }, details)] : []),
      element(
        'div',
        { className: 'actions' },
        element('a', { className: 'button primary', href: projectHash(project.id) }, 'Abrir'),
        duplicate,
        copy,
        remove,
      ),
    );
  };

  void refresh();

  // En un navegador no hay fecha de versión: solo la versión. En el programa, la fecha llega después.
  const about = element('p', { className: 'muted version' }, versionLabel(APP_VERSION, undefined));
  void desktop?.appInfo().then(
    ({ version, date }) => {
      about.textContent = versionLabel(version, date);
    },
    (error) => console.error('No se ha podido leer la versión', error),
  );

  return element(
    'div',
    {},
    ...(live ? [createLiveHome(live, signal)] : []),
    element('h2', {}, 'Nuevo proyecto'),
    createForm(store),
    element('h2', {}, 'Importar'),
    createImportForm(store, signal),
    // El ejecutable se sirve en local: lee de la web publicada.
    createLiveImportForm(store, new LiveCloudClient(undefined, desktop ? PUBLISHED_WEB_URL : ''), signal, () => {
      void refresh();
    }),
    element('h2', {}, 'Proyectos'),
    status,
    saved,
    list,
    about,
  );
}

/** Se puede exportar igualmente, como copia de seguridad. */
async function confirmIncomplete(project: Project): Promise<boolean> {
  const problems = timelineProblems(project);
  if (problems.length === 0) return true;
  const message =
    'Al proyecto le falta algo para generar el vídeo, pero puedes exportarlo como copia de ' +
    `seguridad.\n\n${problems.join('\n')}`;
  const options = [{ value: 'export', label: 'Exportar de todos modos', className: 'primary' }] as const;
  return (await choiceDialog(message, options)) === 'export';
}

function createForm(store: ProjectStore): HTMLFormElement {
  const name = element('input', { name: 'name', autocomplete: 'off' });
  name.setAttribute('aria-describedby', 'name-error');
  const date = element('input', { name: 'date', type: 'date' });
  const competition = element('input', { name: 'competition' });
  const category = element('input', { name: 'category' });
  const error = element('p', { id: 'name-error', className: 'error', role: 'alert' });

  const form = element(
    'form',
    { className: 'card form', noValidate: true },
    field('Nombre del partido (obligatorio)', name),
    error,
    field('Fecha', date),
    field('Competición', competition),
    field('Categoría', category),
    element('button', { className: 'primary' }, 'Crear proyecto'),
  );

  const showNameError = (message: string) => {
    error.textContent = message;
    name.ariaInvalid = message ? 'true' : null;
  };
  name.addEventListener('input', () => showNameError(''));

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!name.value.trim()) {
      showNameError(NAME_REQUIRED);
      name.focus();
      return;
    }
    const project = createProject({
      name: name.value,
      date: date.value,
      competition: competition.value.trim(),
      category: category.value.trim(),
    });
    void store.add(project);
    location.hash = projectHash(project.id);
  });

  return form;
}

/** `AAAA-MM-DD` como `DD/MM/AAAA`, sin pasar por `Date` para no cambiar de día por la zona horaria. */
function formatDate(date: string): string {
  return date.split('-').reverse().join('/');
}
