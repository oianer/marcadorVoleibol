import { element } from '../components/element';
import { errorMessage, field } from '../components/field';
import { createPresentationPreview } from '../components/presentation-preview';
import { withBestOf } from '../domain/create-project';
import {
  MAX_SCREEN_MS,
  MIN_SCREEN_MS,
  presentationWarnings,
  screenDurationProblem,
  type PresentationScreenKind,
} from '../domain/presentation';
import type { BestOf, MatchInfo } from '../domain/project';
import { formatTime, parseTime } from '../domain/video-time';
import { validateInitialState } from '../domain/volleyball-rules';
import type { ProjectStore } from '../services/project-store';

/** Datos del partido, formato y duración del vídeo. Cada cambio válido se guarda al momento. */
export function createMatchView(store: ProjectStore, signal: AbortSignal): HTMLElement {
  const { match, rules } = store.state.project!;
  const preview = createPresentationPreview(() => store.state.project!, signal);
  const save = (change: Partial<MatchInfo>) => {
    store.update((project) => ({ ...project, match: { ...project.match, ...change } }));
    preview.refresh();
  };

  const name = element('input', { value: match.name, autocomplete: 'off' });
  const nameError = errorMessage('match-name-error', name);
  name.addEventListener('input', () => {
    const value = name.value.trim();
    nameError(value ? '' : 'El nombre del partido es obligatorio; se conserva el anterior.');
    if (value) save({ name: value });
  });
  // En uno nuevo, el nombre provisional queda seleccionado para escribir encima.
  if (store.isNew) {
    queueMicrotask(() => {
      name.focus();
      name.select();
    });
  }

  const text = (key: 'date' | 'time' | 'competition' | 'category' | 'venue' | 'note', type = 'text') => {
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
    field('Hora', text('time', 'time')),
    field('Lugar', text('venue')),
    field('Competición', text('competition')),
    field('Categoría', text('category')),
    field('Texto libre para la portada (una línea)', text('note')),
    field('Formato', format),
    formatError.node,
    field('Duración del vídeo (opcional)', duration),
    durationError.node,
    element('p', { className: 'muted' }, 'La duración sirve para avisar de tiempos fuera del vídeo.'),
  );
  form.addEventListener('submit', (event) => event.preventDefault());
  return element(
    'div',
    { className: 'match-view' },
    form,
    presentationCard(store, preview),
  );
}

const SCREENS: readonly { kind: PresentationScreenKind; label: string }[] = [
  { kind: 'cover', label: 'Portada' },
  { kind: 'lineup', label: 'Alineación' },
];

/** Qué pantallas van antes de la grabación, cuánto dura cada una y cómo se ven. */
function presentationCard(
  store: ProjectStore,
  preview: ReturnType<typeof createPresentationPreview>,
): HTMLElement {
  const project = () => store.state.project!;
  const change = (kind: PresentationScreenKind, screen: Partial<{ enabled: boolean; durationMs: number }>) => {
    store.update((current) => ({
      ...current,
      presentation: {
        ...current.presentation,
        [kind]: { ...current.presentation[kind], ...screen },
      },
    }));
    showWarnings();
  };

  const warnings = element('ul', { className: 'warnings' });
  const showWarnings = () => {
    warnings.replaceChildren(
      ...presentationWarnings(project()).map((text) => element('li', {}, text)),
    );
  };

  const rows = SCREENS.map(({ kind, label }) => {
    const { enabled, durationMs } = project().presentation[kind];
    const toggle = element('input', { type: 'checkbox', checked: enabled });
    toggle.addEventListener('change', () => change(kind, { enabled: toggle.checked }));

    const seconds = element('input', {
      type: 'number',
      min: String(MIN_SCREEN_MS / 1000),
      max: String(MAX_SCREEN_MS / 1000),
      step: '1',
      inputMode: 'numeric',
      value: String(durationMs / 1000),
    });
    const error = errorMessage(`presentation-${kind}-duration-error`, seconds);
    seconds.addEventListener('input', () => {
      const ms = seconds.value === '' ? NaN : Number(seconds.value) * 1000;
      const problem = screenDurationProblem(ms);
      error(problem ? `${problem} Se conserva la anterior.` : '');
      if (!problem) change(kind, { durationMs: ms });
    });
    // Al salir del campo vuelve a verse lo guardado.
    seconds.addEventListener('change', () => {
      seconds.value = String(project().presentation[kind].durationMs / 1000);
      error('');
    });

    return element(
      'div',
      { className: 'presentation-row' },
      element('label', { className: 'choice' }, toggle, element('span', {}, `${label} en el vídeo`)),
      field(`Duración de la ${label.toLowerCase()} (segundos)`, seconds),
      error.node,
    );
  });

  showWarnings();
  return element(
    'section',
    { className: 'card form' },
    element('h3', {}, 'Presentación'),
    element(
      'p',
      { className: 'muted' },
      'Pantallas que se ven antes de la grabación, con la portada primero. Los tiempos de los eventos no cambian: se refieren al vídeo original.',
    ),
    ...rows,
    warnings,
    preview.node,
  );
}
