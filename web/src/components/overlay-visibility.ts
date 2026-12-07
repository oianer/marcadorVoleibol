// Cuándo aparece y desaparece el marcador. Es del proyecto: vale para todos sus diseños.
import { overlayStartMs } from '../domain/overlay-visibility';
import type { OverlayVisibility } from '../domain/project';
import { formatTime, parseTime } from '../domain/video-time';
import type { ProjectStore } from '../services/project-store';
import { element } from './element';
import { choice, errorMessage, field, group, radio } from './field';

export function createOverlayVisibility(store: ProjectStore): HTMLElement {
  const { overlay } = store.state.project!;
  const summary = element('p', { role: 'status' });

  const showSummary = () => {
    const project = store.state.project!;
    const start = overlayStartMs(project);
    const { endMs } = project.overlay;
    const from =
      start === null
        ? 'con el primer inicio de set, que todavía no está registrado con su tiempo'
        : `en ${formatTime(start)}`;
    const until = endMs === null ? 'permanece hasta el final del vídeo' : `desaparece en ${formatTime(endMs)}`;
    const never = start !== null && endMs !== null && endMs <= start;
    summary.textContent = never
      ? `⚠ El marcador no llegará a verse: desaparece (${formatTime(endMs)}) antes de aparecer (${formatTime(start)}).`
      : `El marcador aparece ${from} y ${until}.`;
  };

  const save = (change: Partial<OverlayVisibility>) => {
    store.update((project) => ({ ...project, overlay: { ...project.overlay, ...change } }));
    showSummary();
  };

  const startOption = (value: OverlayVisibility['start'], label: string) => {
    const input = radio('overlay-start', overlay.start === value);
    input.addEventListener('change', () => save({ start: value }));
    return choice(input, label);
  };

  const atEnd = radio('overlay-end', overlay.endMs === null);
  const atTime = radio('overlay-end', overlay.endMs !== null);
  const time = element('input', {
    autocomplete: 'off',
    placeholder: '1:30:00',
    value: overlay.endMs === null ? '' : formatTime(overlay.endMs),
  });
  const timeError = errorMessage('overlay-end-error', time);

  /** Sin un tiempo válido se conserva lo anterior. */
  const saveTime = () => {
    const parsed = parseTime(time.value);
    if (parsed.ok) save({ endMs: parsed.ms });
    return parsed;
  };
  time.addEventListener('input', () => {
    atTime.checked = true;
    timeError('');
    saveTime();
  });
  time.addEventListener('change', () => {
    const parsed = saveTime();
    timeError(parsed.ok ? '' : parsed.error);
  });
  atTime.addEventListener('change', () => {
    saveTime();
    time.focus();
  });
  atEnd.addEventListener('change', () => {
    timeError('');
    save({ endMs: null });
  });

  showSummary();
  return element(
    'form',
    { className: 'card form', noValidate: true, onsubmit: (event) => event.preventDefault() },
    element('h3', {}, 'Cuándo se ve'),
    group(
      'Aparece',
      startOption('first_set_start', 'Con el primer inicio de set'),
      startOption('video_start', 'Al comenzar el vídeo'),
    ),
    group(
      'Desaparece',
      choice(atEnd, 'Al acabar el vídeo'),
      choice(atTime, 'En un tiempo dado'),
    ),
    field('Tiempo en que desaparece', time),
    timeError.node,
    summary,
  );
}
