import { projectHash } from '../app/routes';
import type { Project } from '../domain/project';
import { importProject, type ConflictChoice } from '../import/import-project';
import type { ProjectStore } from '../services/project-store';
import { choiceDialog } from './choice-dialog';
import { element } from './element';
import { errorMessage, field } from './field';

/** Elegir un ZIP exportado e importarlo. Al terminar abre el proyecto. */
export function createImportForm(store: ProjectStore, signal: AbortSignal): HTMLElement {
  const input = element('input', { type: 'file', accept: '.zip,application/zip' });
  const error = errorMessage('import-error', input);
  const progress = element('p', { className: 'muted', role: 'status' });

  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    // Para poder volver a elegir el mismo archivo.
    input.value = '';
    input.disabled = true;
    error('');
    progress.textContent = `Importando «${file.name}»…`;
    try {
      const result = await importProject(store, file, askConflict);
      if (result.kind === 'failed') error(`«${file.name}»: ${result.error}`);
      if (result.kind === 'imported') {
        // Si mientras tanto se ha ido a otra parte, no se le saca de allí: se vuelve a mostrar,
        // porque al importar ha quedado abierto el proyecto del archivo.
        if (signal.aborted) window.dispatchEvent(new HashChangeEvent('hashchange'));
        else location.hash = projectHash(result.project.id);
      }
    } catch (cause) {
      console.error('No se ha podido importar el proyecto', cause);
      error(`No se ha podido importar «${file.name}».`);
    }
    progress.textContent = '';
    input.disabled = false;
  });

  return element(
    'form',
    { className: 'card form', onsubmit: (event) => event.preventDefault() },
    field('Importar un proyecto (archivo ZIP)', input),
    error.node,
    progress,
  );
}

function askConflict(existing: Project, imported: Project): Promise<ConflictChoice> {
  const saved = (project: Project) => new Date(project.updatedAt).toLocaleString('es-ES');
  return choiceDialog(
    `Ya tienes el proyecto «${existing.match.name}», modificado el ${saved(existing)}. ` +
      `El del archivo es del ${saved(imported)}. ¿Qué quieres hacer?`,
    [
      { value: 'replace', label: 'Reemplazar', className: 'danger' },
      { value: 'copy', label: 'Guardar como copia', className: 'primary' },
    ],
  );
}
