import { element } from '../components/element';
import { createImportForm } from '../components/import-form';
import type { Project } from '../domain/project';
import { timelineProblems } from '../domain/timeline';
import { exportFileName, exportProject } from '../export/export-project';
import type { ProjectStore } from '../services/project-store';
import type { Desktop } from '../services/desktop';
import { loadTextMeasurer } from '../services/text-measurer';
import type { AppContext } from './app-context';

/** Descargar el proyecto como ZIP, avisando de lo que impide generar el vídeo, e importar otro. */
export function createExportView(store: ProjectStore, signal: AbortSignal, { desktop }: AppContext): HTMLElement {
  const project = store.state.project!;
  const problems = timelineProblems(project);

  const readiness =
    problems.length === 0
      ? element('p', {}, 'El proyecto está listo para generar el vídeo.')
      : element(
          'div',
          { className: 'export-warning' },
          element(
            'p',
            {},
            'No se podrá generar el vídeo. Puedes exportarlo igualmente como copia de seguridad.',
          ),
          element('ul', {}, ...problems.map((problem) => element('li', {}, problem))),
        );

  const button = element(
    'button',
    { type: 'button', className: 'primary' },
    problems.length === 0 ? 'Exportar ZIP' : 'Exportar de todos modos',
  );
  const progress = element('p', { className: 'muted', role: 'status' });
  const error = element('p', { className: 'error', role: 'alert' });

  button.addEventListener('click', async () => {
    button.disabled = true;
    error.textContent = '';
    progress.textContent = 'Preparando el archivo…';
    try {
      const path = await (desktop ? saveWithDialog(project, desktop) : download(project));
      progress.textContent = path === null ? '' : `Se ha guardado «${path}».`;
    } catch (cause) {
      console.error('No se ha podido exportar el proyecto', cause);
      progress.textContent = '';
      error.textContent = 'No se ha podido exportar el proyecto.';
    }
    button.disabled = false;
  });

  return element(
    'div',
    { className: 'export-view' },
    element(
      'section',
      { className: 'card' },
      element('h3', {}, 'Exportar'),
      element(
        'p',
        { className: 'muted' },
        'El ZIP contiene el proyecto completo. Sirve de copia de seguridad, para llevarlo a otro ' +
          'equipo y para generar el vídeo.',
      ),
      readiness,
      element('div', { className: 'actions' }, button),
      progress,
      error,
    ),
    ...(desktop ? [generatorCard(desktop)] : []),
    createImportForm(store, signal),
  );
}

/** Hasta que la propia interfaz genere el vídeo. */
function generatorCard(desktop: Desktop): HTMLElement {
  const error = element('p', { className: 'error', role: 'alert' });
  const button = element('button', { type: 'button' }, 'Abrir el generador');
  button.addEventListener('click', async () => {
    error.textContent = '';
    try {
      await desktop.openGenerator();
    } catch (cause) {
      console.error('No se ha podido abrir el generador', cause);
      error.textContent = 'No se ha podido abrir el generador.';
    }
  });
  return element(
    'section',
    { className: 'card' },
    element('h3', {}, 'Generar el vídeo'),
    element('p', { className: 'muted' }, 'Exporta el ZIP y ábrelo en el generador junto con el vídeo.'),
    element('div', { className: 'actions' }, button),
    error,
  );
}

async function createPackage(project: Project): Promise<Blob> {
  return exportProject(project, { measure: await loadTextMeasurer() });
}

async function saveWithDialog(project: Project, desktop: Desktop): Promise<string | null> {
  return desktop.saveZip(exportFileName(project), await createPackage(project));
}

async function download(project: Project): Promise<string> {
  const zip = await createPackage(project);
  const name = exportFileName(project);
  const url = URL.createObjectURL(zip);
  element('a', { href: url, download: name }).click();
  // No de inmediato: algunos navegadores aún no han empezado a leerlo.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return name;
}
