import { element } from '../components/element';
import {
  choice,
  errorMessage,
  groupFooter,
  listGroup,
  row,
  segmented,
  segmentedRow,
  stackedRow,
} from '../components/field';
import { createCoverPlacement } from '../components/cover-editor';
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
import { validateInitialState } from '../domain/volleyball-rules';
import type { ProjectStore } from '../services/project-store';
import type { VideoPlayer } from '../services/video-player';
import type { AppContext } from './app-context';
import { createFormatRules } from './format-rules-form';
import { beforeFirstSet, formatBlocked } from './set-start-text';

/** Datos del partido y formato, con sus reglas. Cada cambio válido se guarda al momento. */
export function createMatchView(
  store: ProjectStore,
  signal: AbortSignal,
  { player, sponsors }: AppContext,
): HTMLElement {
  const { match, rules } = store.state.project!;
  const preview = createPresentationPreview(store, signal, player, sponsors);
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
  // También se puede cambiar desde la cabecera.
  const projectId = store.state.project!.id;
  let shownName = match.name;
  const unsubscribe = store.subscribe(({ project }) => {
    if (project?.id !== projectId || project.match.name === shownName) return;
    shownName = project.match.name;
    // Mientras se escribe aquí, no se toca.
    if (document.activeElement !== name) {
      name.value = shownName;
      nameError('');
    }
    preview.refresh();
  });
  signal.addEventListener('abort', unsubscribe);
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

  const format = segmented(
    'Formato',
    'match-format',
    [
      ['3', 'Mejor de 3 sets'],
      ['5', 'Mejor de 5 sets'],
      ['friendly', 'Amistoso'],
    ],
    String(rules.bestOf),
  );
  const formatError = errorMessage('match-format-error', format.node);
  const formatRules = createFormatRules(store);
  format.node.addEventListener('change', () => {
    const project = store.state.project!;
    const bestOf: BestOf = format.value === 'friendly' ? 'friendly' : (Number(format.value) as 3 | 5);
    const changed = withBestOf(project.rules, bestOf);
    const [reason] = validateInitialState(changed, project.initialState);
    if (reason) {
      format.value = String(project.rules.bestOf);
      const target = bestOf === 'friendly' ? 'amistoso' : `al mejor de ${bestOf}`;
      formatError(formatBlocked(target, reason, !beforeFirstSet(project)));
      return;
    }
    formatError('');
    store.update((current) => ({ ...current, rules: changed }));
    formatRules.refresh();
  });

  const form = element(
    'form',
    { noValidate: true },
    listGroup(
      'Partido',
      stackedRow('Nombre del partido (obligatorio)', name),
      nameError.node,
      row('Fecha', text('date', 'date'), 'date'),
      row('Hora', text('time', 'time'), 'date'),
      row('Lugar', text('venue'), 'aligned'),
      row('Competición', text('competition'), 'aligned'),
      row('Categoría', text('category'), 'aligned'),
      row('Texto libre para la portada (una línea)', text('note')),
    ),
    listGroup(
      'Formato',
      segmentedRow('Se juega al', format),
      formatError.node,
      ...formatRules.rows,
      formatRules.error,
    ),
  );
  form.addEventListener('submit', (event) => event.preventDefault());
  return element(
    'div',
    { className: 'match-view' },
    form,
    presentationCard(store, signal, player, preview),
  );
}

const SCREENS: readonly { kind: PresentationScreenKind; label: string }[] = [
  { kind: 'cover', label: 'Portada' },
  { kind: 'lineup', label: 'Alineación' },
];

/** Qué pantallas van antes de la grabación, cuánto dura cada una y cómo se ven. */
function presentationCard(
  store: ProjectStore,
  signal: AbortSignal,
  player: VideoPlayer | null,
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

    // La portada también puede ir encima de la grabación.
    const placement =
      kind === 'cover' ? createCoverPlacement(store, signal, player, () => preview.refresh()).nodes : [];
    return listGroup(
      label,
      choice(toggle, `${label} en el vídeo`),
      ...placement,
      row(`Duración de la ${label.toLowerCase()} (segundos)`, seconds, 'short'),
      error.node,
    );
  });

  showWarnings();
  return element(
    'section',
    { ariaLabel: 'Portada y alineación' },
    element('h3', { className: 'visually-hidden' }, 'Portada (opcional)'),
    ...rows,
    groupFooter(warnings),
    preview.node,
  );
}
