import {
  canMoveDown,
  canMoveUp,
  describeChanges,
  describeFinished,
  describeJobLimit,
  panelSections,
  structureKey,
  waitingPlace,
} from '../app/queue-panel-text';
import type { Desktop, VideoJob, VideoQueue } from '../services/desktop';
import { describeProgress } from '../services/video-progress';
import type { VideoQueueWatcher } from '../services/video-queue';
import { choiceDialog } from './choice-dialog';
import { element } from './element';
import { arrowDownIcon, arrowUpIcon, folderIcon, playIcon, trashIcon } from './icons';

/** El que está abierto: no se abren dos a la vez. */
let opened: HTMLDialogElement | null = null;

/**
 * Panel «Trabajos pendientes» (C8): lo que se genera, lo que espera y lo ya terminado, con lo que se puede
 * hacer con cada cosa. Sigue la misma consulta de la cola que «Vídeo» y la barra de estado, sin otra.
 */
export function openQueuePanel(desktop: Desktop, queue: VideoQueueWatcher): void {
  if (opened) return;
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;

  const title = element('h2', { id: 'queue-panel-title', tabIndex: -1 }, 'Trabajos pendientes');
  const close = element('button', { type: 'button', className: 'button button--plain' }, 'Cerrar');
  // Solo cambios de estado: el porcentaje cambia cada segundo y no se anuncia.
  const live = element('p', { className: 'visually-hidden', role: 'status' });
  const error = element('p', { className: 'error', role: 'alert' });
  const body = element('div', { className: 'queue-panel__body' });
  const dialog = element(
    'dialog',
    { className: 'queue-panel' },
    element('header', { className: 'queue-panel__header' }, title, close),
    element('div', { className: 'queue-panel__scroll' }, live, error, body),
  );
  dialog.setAttribute('aria-labelledby', title.id);

  /** Lo que se actualiza en su sitio cada segundo, sin dibujar de nuevo. */
  let progress: { id: string; text: HTMLElement; bar: HTMLProgressElement } | null = null;
  let shownKey = '';
  let current: VideoQueue = queue.queue;
  let busy = false;

  const announce = (text: string) => {
    live.textContent = text;
  };

  /** Hace lo pedido, refresca la cola y avisa si falla; no deja pulsar dos veces seguidas. */
  const act = async (failure: string, action: () => Promise<string | void>): Promise<void> => {
    if (busy) return;
    busy = true;
    error.textContent = '';
    try {
      const note = await action();
      await queue.refresh();
      if (note) announce(note);
    } catch (cause) {
      console.error(failure, cause);
      error.textContent = failure;
    } finally {
      busy = false;
    }
  };

  const button = (label: string, key: string, job: VideoJob, variant = 'button--tinted', icon?: SVGSVGElement) => {
    const node = element('button', { type: 'button', className: `button ${variant}` });
    node.dataset['key'] = key;
    // Con varios trabajos, «Subir» solo no dice cuál: el nombre va en la etiqueta accesible.
    node.setAttribute('aria-label', `${label}: ${job.name}`);
    if (icon) node.append(icon);
    node.append(label);
    return node;
  };

  const moveButton = (job: VideoJob, offset: -1 | 1) => {
    const up = offset === -1;
    const node = button(up ? 'Subir' : 'Bajar', `${job.id}:${up ? 'up' : 'down'}`, job, 'button--tinted', up ? arrowUpIcon() : arrowDownIcon());
    node.addEventListener('click', () =>
      act('No se ha podido cambiar el orden.', async () => {
        if (!(await desktop.moveVideo(job.id, offset))) return `«${job.name}» ya no se puede mover.`;
        await queue.refresh();
        const place = waitingPlace(queue.queue, job.id);
        return place === null ? undefined : `«${job.name}» pasa al puesto ${place}.`;
      }),
    );
    return node;
  };

  const cancelButton = (job: VideoJob) => {
    const node = button('Cancelar', `${job.id}:cancel`, job, 'button--destructive');
    node.disabled = job.cancelling;
    node.addEventListener('click', async () => {
      const choice = await choiceDialog(
        `¿Cancelar el vídeo «${job.name}»? Se perderá lo que lleva generado.`,
        [{ value: 'cancel-video', label: 'Cancelar el vídeo', className: 'button--destructive' }],
        { cancelLabel: 'Seguir generando', signal: abortWith(dialog) },
      );
      if (choice !== 'cancel-video') return;
      await act('No se ha podido cancelar.', async () => {
        await desktop.cancelVideo(job.id);
      });
    });
    return node;
  };

  const removeButton = (job: VideoJob, label: string) => {
    const node = button(label, `${job.id}:remove`, job, 'button--tinted', trashIcon());
    node.addEventListener('click', () =>
      act('No se ha podido quitar.', async () => {
        await desktop.removeVideo(job.id);
      }),
    );
    return node;
  };

  const folderButton = (job: VideoJob) => {
    const node = button('Abrir carpeta', `${job.id}:folder`, job, 'button--tinted', folderIcon());
    node.addEventListener('click', () =>
      act('No se ha podido abrir la carpeta.', async () => {
        await desktop.openVideoFolder(job.id);
      }),
    );
    return node;
  };

  /** Tras volver a abrir, la cola espera a que se pida seguir (C6). */
  const pausedNote = () => {
    const resume = element('button', { type: 'button', className: 'button button--filled' }, playIcon(), 'Reanudar');
    resume.dataset['key'] = 'resume';
    resume.addEventListener('click', () =>
      act('No se ha podido reanudar.', async () => {
        await desktop.resumeVideos();
        return 'Cola reanudada.';
      }),
    );
    return element('div', { className: 'queue-paused' }, element('p', {}, 'En pausa'), resume);
  };

  /** Nombre del vídeo y del proyecto, y el peso máximo con su modo si lo tiene. */
  const heading = (job: VideoJob): HTMLElement[] => [
    element('strong', { className: 'queue-job__name' }, job.name),
    element('span', { className: 'muted' }, job.projectName),
    ...(describeJobLimit(job) ? [element('span', { className: 'muted' }, describeJobLimit(job))] : []),
  ];

  const item = (job: VideoJob, ...rest: (Node | string)[]) => {
    const node = element('li', { className: 'queue-job', tabIndex: -1 }, ...heading(job), ...rest);
    node.dataset['job'] = job.id;
    return node;
  };

  const section = (label: string, ...content: Node[]) =>
    element('section', { className: 'queue-section', ariaLabel: label }, element('h3', {}, label), ...content);

  const build = (queueNow: VideoQueue): Node[] => {
    const { running, waiting, finished } = panelSections(queueNow);
    progress = null;
    const sections: Node[] = [];

    if (running) {
      const text = element('span', { className: 'numeric' }, describeProgress(running));
      const bar = element('progress', { max: 1, value: running.fraction ?? 0, ariaLabel: `Progreso de «${running.name}»` });
      if (running.fraction === null) bar.removeAttribute('value');
      progress = { id: running.id, text, bar };
      sections.push(
        section(
          'En marcha',
          element('ul', { className: 'queue-list' }, item(running, text, bar, element('div', { className: 'actions' }, cancelButton(running)))),
        ),
      );
    }

    if (waiting.length > 0) {
      sections.push(
        section(
          'En cola',
          ...(queueNow.paused && !running ? [pausedNote()] : []),
          element(
            'ol',
            { className: 'queue-list' },
            ...waiting.map((job) =>
              item(
                job,
                element(
                  'div',
                  { className: 'actions' },
                  ...(canMoveUp(queueNow, job) ? [moveButton(job, -1)] : []),
                  ...(canMoveDown(queueNow, job) ? [moveButton(job, 1)] : []),
                  removeButton(job, 'Quitar de la cola'),
                ),
              ),
            ),
          ),
        ),
      );
    }

    if (finished.length > 0) {
      const clear = element('button', { type: 'button', className: 'button button--plain' }, 'Quitar los terminados');
      clear.dataset['key'] = 'clear';
      clear.addEventListener('click', () =>
        act('No se han podido quitar.', async () => {
          for (const job of finished) await desktop.removeVideo(job.id);
        }),
      );
      sections.push(
        section(
          'Terminados',
          element(
            'ul',
            { className: 'queue-list' },
            ...finished.map((job) =>
              item(
                job,
                element('span', { className: job.state === 'failed' ? 'error' : 'queue-job__result' }, describeFinished(job)),
                element(
                  'div',
                  { className: 'actions' },
                  ...(job.state === 'done' ? [folderButton(job)] : []),
                  removeButton(job, 'Quitar'),
                ),
              ),
            ),
          ),
          clear,
        ),
      );
    }

    if (sections.length === 0) sections.push(element('p', { className: 'empty' }, 'No hay vídeos en la cola.'));
    return sections;
  };

  /** Dónde queda el foco tras dibujar de nuevo: el mismo botón, otro del mismo trabajo, o el trabajo. */
  const focusAfter = (key: string | undefined, jobId: string | undefined) => {
    const find = (selector: string) => body.querySelector<HTMLElement>(selector);
    const target =
      (key && find(`[data-key="${CSS.escape(key)}"]`)) ||
      (jobId && (find(`[data-job="${CSS.escape(jobId)}"] button`) ?? find(`[data-job="${CSS.escape(jobId)}"]`))) ||
      title;
    target.focus();
  };

  const render = (next: VideoQueue) => {
    const key = structureKey(next);
    if (key !== shownKey) {
      shownKey = key;
      const active = document.activeElement;
      const focused = active instanceof HTMLElement && body.contains(active) ? active : null;
      const focusKey = focused?.dataset['key'];
      const focusJob = focused?.closest<HTMLElement>('[data-job]')?.dataset['job'];
      body.replaceChildren(...build(next));
      if (focused) focusAfter(focusKey, focusJob);
    } else if (progress) {
      const running = next.jobs.find(({ id }) => id === progress?.id);
      if (running) {
        progress.text.textContent = describeProgress(running);
        if (running.fraction !== null) progress.bar.value = running.fraction;
      }
    }
  };

  const unsubscribe = queue.subscribe((next) => {
    const notes = describeChanges(current, next);
    current = next;
    render(next);
    if (notes.length > 0) announce(notes.join('. '));
  });

  const closePanel = () => dialog.close();
  close.addEventListener('click', closePanel);
  window.addEventListener('hashchange', closePanel);
  dialog.addEventListener('close', () => {
    unsubscribe();
    window.removeEventListener('hashchange', closePanel);
    dialog.remove();
    opened = null;
    if (opener?.isConnected) opener.focus();
  });

  document.body.append(dialog);
  opened = dialog;
  dialog.showModal();
  title.focus();
  void queue.refresh();
}

/** Una señal que se activa al cerrarse el panel, para cerrar con él lo que se abra encima. */
function abortWith(dialog: HTMLDialogElement): AbortSignal {
  const controller = new AbortController();
  dialog.addEventListener('close', () => controller.abort(), { once: true });
  return controller.signal;
}
