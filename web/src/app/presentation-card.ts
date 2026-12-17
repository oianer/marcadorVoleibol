import { element } from '../components/element';
import { choice, errorMessage, groupFooter, listGroup, row } from '../components/field';
import { createCoverPlacement } from '../components/cover-editor';
import { createPresentationPreview } from '../components/presentation-preview';
import {
  MAX_SCREEN_MS,
  MIN_SCREEN_MS,
  presentationWarnings,
  screenDurationProblem,
  type PresentationScreenKind,
} from '../domain/presentation';
import type { ProjectStore } from '../services/project-store';
import type { AppContext } from './app-context';

const SCREENS: readonly { kind: PresentationScreenKind; label: string }[] = [
  { kind: 'cover', label: 'Portada' },
  { kind: 'lineup', label: 'Alineación' },
];

/**
 * Qué pantallas van antes de la grabación, cuánto dura cada una y cómo se ven. Va en «Diseño»,
 * bajo la vista previa del marcador.
 */
export function createPresentationCard(
  store: ProjectStore,
  signal: AbortSignal,
  { player, sponsors }: AppContext,
): HTMLElement {
  const preview = createPresentationPreview(store, signal, player, sponsors);
  // El nombre se cambia desde la cabecera y el diseño desde esta pantalla: la vista previa los sigue.
  let { match, designs, activeDesignId } = store.state.project!;
  const unsubscribe = store.subscribe(({ project }) => {
    if (!project) return;
    if (project.match === match && project.designs === designs && project.activeDesignId === activeDesignId) return;
    ({ match, designs, activeDesignId } = project);
    preview.refresh();
  });
  signal.addEventListener('abort', unsubscribe);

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
    { className: 'design-view__presentation', ariaLabel: 'Portada y alineación' },
    element('h3', { className: 'visually-hidden' }, 'Portada (opcional)'),
    ...rows,
    groupFooter(warnings),
    preview.node,
  );
}
