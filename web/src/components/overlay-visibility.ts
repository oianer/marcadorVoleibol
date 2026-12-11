// Cuándo aparece y desaparece el marcador. Es del proyecto: vale para todos sus diseños.
import { overlayStartMs } from '../domain/overlay-visibility';
import type { OverlayVisibility } from '../domain/project';
import { formatTime, parseTime } from '../domain/video-time';
import type { ProjectStore } from '../services/project-store';
import { element } from './element';
import {
  errorMessage,
  groupFooter,
  listGroup,
  row,
  segmented,
  segmentedRow,
} from './field';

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

  const start = segmented<OverlayVisibility['start']>(
    'Aparece',
    'overlay-start',
    [
      ['first_set_start', 'Con el primer inicio de set'],
      ['video_start', 'Al comenzar el vídeo'],
    ],
    overlay.start,
  );
  start.node.addEventListener('change', () => save({ start: start.value }));

  const end = segmented(
    'Desaparece',
    'overlay-end',
    [
      ['video', 'Al acabar el vídeo'],
      ['time', 'En un tiempo dado'],
    ],
    overlay.endMs === null ? 'video' : 'time',
  );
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
    end.value = 'time';
    timeError('');
    saveTime();
  });
  time.addEventListener('change', () => {
    const parsed = saveTime();
    timeError(parsed.ok ? '' : parsed.error);
  });
  end.node.addEventListener('change', () => {
    if (end.value === 'time') {
      saveTime();
      time.focus();
      return;
    }
    timeError('');
    save({ endMs: null });
  });

  showSummary();
  return element(
    'form',
    { noValidate: true, onsubmit: (event) => event.preventDefault() },
    listGroup(
      'Cuándo se ve',
      segmentedRow('Aparece', start),
      segmentedRow('Desaparece', end),
      row('Tiempo en que desaparece', time),
      timeError.node,
    ),
    groupFooter(summary),
  );
}
