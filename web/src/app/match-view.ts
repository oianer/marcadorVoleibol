import { element } from '../components/element';
import { field } from '../components/field';
import { withBestOf } from '../domain/create-project';
import type { BestOf, MatchInfo } from '../domain/project';
import { formatTime, parseTime } from '../domain/video-time';
import { validateInitialState } from '../domain/volleyball-rules';
import type { ProjectStore } from '../services/project-store';

/** Datos del partido, formato y duración del vídeo. Cada cambio válido se guarda al momento. */
export function createMatchView(store: ProjectStore): HTMLElement {
  const { match, rules } = store.state.project!;
  const save = (change: Partial<MatchInfo>) =>
    store.update((project) => ({ ...project, match: { ...project.match, ...change } }));

  const name = element('input', { value: match.name, autocomplete: 'off' });
  const nameError = errorMessage('match-name-error', name);
  name.addEventListener('input', () => {
    const value = name.value.trim();
    nameError(value ? '' : 'El nombre del partido es obligatorio; se conserva el anterior.');
    if (value) save({ name: value });
  });

  const text = (key: 'date' | 'competition' | 'category', type = 'text') => {
    const input = element('input', { type, value: match[key] });
    input.addEventListener('input', () => save({ [key]: input.value.trim() }));
    return input;
  };

  const format = element(
    'select',
    {},
    element('option', { value: '3' }, 'Al mejor de 3 sets'),
    element('option', { value: '5' }, 'Al mejor de 5 sets'),
  );
  format.value = String(rules.bestOf);
  const formatError = errorMessage('match-format-error', format);
  format.addEventListener('change', () => {
    const project = store.state.project!;
    const bestOf = Number(format.value) as BestOf;
    const changed = withBestOf(project.rules, bestOf);
    const [reason] = validateInitialState(changed, project.initialState);
    if (reason) {
      format.value = String(project.rules.bestOf);
      formatError(`No se puede cambiar al mejor de ${bestOf}. ${reason} Ajústalo antes en Sets.`);
      return;
    }
    formatError('');
    store.update((current) => ({ ...current, rules: changed }));
  });

  const duration = element('input', {
    value: match.videoDurationMs === null ? '' : formatTime(match.videoDurationMs),
    placeholder: '1:45:00',
    autocomplete: 'off',
  });
  const durationError = errorMessage('match-duration-error', duration);
  duration.addEventListener('change', () => {
    if (!duration.value.trim()) {
      durationError('');
      save({ videoDurationMs: null });
      return;
    }
    const parsed = parseTime(duration.value);
    if (!parsed.ok || parsed.ms === 0) {
      durationError(parsed.ok ? 'La duración debe ser mayor que cero.' : parsed.error);
      return;
    }
    durationError('');
    duration.value = formatTime(parsed.ms);
    save({ videoDurationMs: parsed.ms });
  });

  const form = element(
    'form',
    { className: 'card form', noValidate: true },
    field('Nombre del partido (obligatorio)', name),
    nameError.node,
    field('Fecha', text('date', 'date')),
    field('Competición', text('competition')),
    field('Categoría', text('category')),
    field('Formato', format),
    formatError.node,
    field('Duración del vídeo (opcional)', duration),
    durationError.node,
    element('p', { className: 'muted' }, 'La duración sirve para avisar de tiempos fuera del vídeo.'),
  );
  form.addEventListener('submit', (event) => event.preventDefault());
  return form;
}

/** Mensaje de error de un control: lo muestra y marca el control como no válido. */
function errorMessage(id: string, control: HTMLElement) {
  const node = element('p', { id, className: 'error', role: 'alert' });
  control.setAttribute('aria-describedby', id);
  const show = (message: string) => {
    node.textContent = message;
    control.ariaInvalid = message ? 'true' : null;
  };
  return Object.assign(show, { node });
}
