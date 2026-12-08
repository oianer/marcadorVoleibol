import { element } from '../components/element';
import { createImportForm } from '../components/import-form';
import type { Project } from '../domain/project';
import { timelineProblems } from '../domain/timeline';
import { exportFileName, exportProject } from '../export/export-project';
import type { ProjectStore } from '../services/project-store';
import { loadTextMeasurer } from '../services/text-measurer';

/** Descargar el proyecto como ZIP, avisando de lo que impide generar el vídeo, e importar otro. */
export function createExportView(store: ProjectStore, signal: AbortSignal): HTMLElement {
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
      const name = await download(project);
      progress.textContent = `Se ha descargado «${name}».`;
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
          'navegador y para generar el vídeo con VolleyScore Renderer.',
      ),
      readiness,
      element('div', { className: 'actions' }, button),
      progress,
      error,
    ),
    createImportForm(store, signal),
  );
}

async function download(project: Project): Promise<string> {
  const zip = await exportProject(project, { measure: await loadTextMeasurer() });
  const name = exportFileName(project);
  const url = URL.createObjectURL(zip);
  element('a', { href: url, download: name }).click();
  // No de inmediato: algunos navegadores aún no han empezado a leerlo.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return name;
}
