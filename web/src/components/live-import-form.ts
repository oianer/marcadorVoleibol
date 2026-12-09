import { projectHash } from '../app/routes';
import { normalizeReadCode, type CloudMatchRecord } from '../domain/live-cloud';
import {
  liveMatchName,
  overviewLiveMatch,
  type LiveImportChoice,
  type LiveSet,
} from '../domain/live-import';
import type { Project } from '../domain/project';
import type { ConflictChoice } from '../import/import-project';
import { importLiveMatch } from '../import/import-live-match';
import type { LiveCloudClient } from '../services/live-cloud-client';
import type { ProjectStore } from '../services/project-store';
import { choiceDialog } from './choice-dialog';
import { element } from './element';
import { choice, errorMessage, field, radio } from './field';

const MESSAGES = {
  invalid: 'El código tiene 6 letras y números, como «K7M3QX».',
  offline: 'Para importar por código hace falta conexión a internet. Comprueba la conexión y vuelve a intentarlo.',
  missing: (code: string) =>
    `No hay ningún partido con el código ${code}. Comprueba que está bien escrito: los partidos se ` +
    'borran 30 días después de su último cambio.',
  unavailable: 'El servidor no responde ahora. Vuelve a intentarlo en un rato.',
  noSets: 'Elige al menos un set.',
};

/**
 * Buscar un partido anotado en directo por su código, elegir el partido entero o algunos sets e
 * importarlo. Con un proyecto, lo abre; con varios, llama a `onImported` para que se vean en la lista.
 */
export function createLiveImportForm(
  store: ProjectStore,
  cloud: LiveCloudClient,
  signal: AbortSignal,
  onImported: (projects: readonly Project[]) => void,
): HTMLElement {
  const input = element('input', {
    name: 'live-code',
    autocomplete: 'off',
    spellcheck: false,
    maxLength: 8,
    placeholder: 'K7M3QX',
  });
  input.autocapitalize = 'characters';
  const search = element('button', { className: 'primary' }, 'Buscar');
  const error = errorMessage('live-import-error', input);
  const progress = element('p', { className: 'muted', role: 'status' });
  const found = element('div', { className: 'live-import' });

  const form = element(
    'form',
    { className: 'card form', noValidate: true },
    field('Importar por código (partido anotado en directo)', input),
    element('div', { className: 'actions' }, search),
    error.node,
    progress,
    found,
  );

  input.addEventListener('input', () => {
    error('');
    found.replaceChildren();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    found.replaceChildren();
    const code = normalizeReadCode(input.value);
    if (!code) {
      error(MESSAGES.invalid);
      input.focus();
      return;
    }
    error('');
    search.disabled = true;
    progress.textContent = `Buscando el partido ${code}…`;
    const result = await cloud.readLog(code);
    progress.textContent = '';
    search.disabled = false;
    if (signal.aborted) return;
    if (result.kind === 'record') found.replaceChildren(choices(result.record));
    else error(result.kind === 'missing' ? MESSAGES.missing(code) : MESSAGES[result.kind]);
  });

  /** Lo encontrado, con la elección de qué importar. */
  const choices = (record: CloudMatchRecord): HTMLElement => {
    const overview = overviewLiveMatch(record);
    const { teams, setsWon, sets, inProgress } = overview;

    const whole = radio('live-import-kind', true);
    const bySets = radio('live-import-kind', false);
    const setInputs = sets.map((set) => ({
      set,
      input: element('input', { type: 'checkbox', checked: true, disabled: true }),
    }));
    const showSets = () => setInputs.forEach(({ input }) => (input.disabled = !bySets.checked));
    whole.addEventListener('change', showSets);
    bySets.addEventListener('change', showSets);

    const choiceError = element('p', { className: 'error', role: 'alert' });
    const confirm = element('button', { type: 'button', className: 'primary' }, 'Importar');

    confirm.addEventListener('click', async () => {
      const selected = setInputs.filter(({ input }) => input.checked).map(({ set }) => set.setNumber);
      if (bySets.checked && selected.length === 0) {
        choiceError.textContent = MESSAGES.noSets;
        return;
      }
      choiceError.textContent = '';
      const chosen: LiveImportChoice = bySets.checked
        ? { kind: 'sets', setNumbers: selected }
        : { kind: 'match' };
      confirm.disabled = true;
      try {
        const result = await importLiveMatch(store, record, chosen, askConflict);
        if (result.kind === 'imported') {
          found.replaceChildren();
          input.value = '';
          finish(result.projects);
        }
      } catch (cause) {
        console.error('No se ha podido importar el partido', cause);
        choiceError.textContent = 'No se ha podido importar el partido.';
      }
      confirm.disabled = false;
    });

    return element(
      'div',
      {},
      element('h3', {}, liveMatchName(teams)),
      element('p', {}, `Sets: ${setsWon.A}-${setsWon.B}${inProgress ? ' · en juego' : ' · terminado'}`),
      ...(inProgress
        ? [
            element(
              'p',
              { className: 'notice' },
              'El partido aún se está anotando: se importará lo anotado hasta ahora. ' +
                'Lo que se anote después no llegará al proyecto, pero puedes importarlo de nuevo.',
            ),
          ]
        : []),
      element(
        'fieldset',
        {},
        element('legend', {}, 'Qué importar'),
        choice(whole, 'El partido entero, en un proyecto'),
        choice(bySets, 'Sets por separado, un proyecto por set'),
        ...setInputs.map(({ set, input }) => choice(input, setLabel(set))),
      ),
      choiceError,
      element('div', { className: 'actions' }, confirm),
    );
  };

  const finish = (projects: readonly Project[]) => {
    const [first] = projects;
    if (projects.length === 1 && first) {
      if (!signal.aborted) location.hash = projectHash(first.id);
      return;
    }
    // Al guardarlos han quedado abiertos; ninguno se está editando.
    store.close();
    progress.textContent = `Se han creado ${projects.length} proyectos.`;
    onImported(projects);
  };

  return form;
}

function setLabel({ setNumber, score, winner }: LiveSet): string {
  return `Set ${setNumber}: ${score.A}-${score.B}${winner ? '' : ' (en juego)'}`;
}

function askConflict(existing: readonly Project[]): Promise<ConflictChoice> {
  const list = existing.map((project) => `«${project.match.name}»`).join(', ');
  const message =
    existing.length === 1
      ? `Ya importaste esto antes: ${list}. ¿Qué quieres hacer?`
      : `Ya importaste antes parte de esto: ${list}. ¿Qué quieres hacer con ellos?`;
  return choiceDialog(
    `${message} Al reemplazar se pierden los cambios hechos en el escritorio.`,
    [
      { value: 'replace', label: 'Reemplazar', className: 'danger' },
      { value: 'copy', label: 'Guardar como copia', className: 'primary' },
    ],
  );
}
