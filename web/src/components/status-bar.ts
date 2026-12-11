import { APP_VERSION, versionLabel } from '../domain/app-info';
import type { Desktop, VideoStatus } from '../services/desktop';
import type { ProjectStore } from '../services/project-store';
import { describeProgress } from '../services/video-progress';
import { element } from './element';

/** Mientras se genera, para que el porcentaje avance; si no, solo para enterarse de que empieza. */
const RUNNING_POLL_MS = 1000;
const IDLE_POLL_MS = 3000;

/**
 * Barra discreta al pie de las pantallas de un proyecto (D7): si está guardado y, en el programa, el
 * vídeo que se esté generando, desde cualquier sección, y la versión. Solo usa lo que ya se sabe:
 * el estado del guardado y `videoStatus()`.
 */
export function createStatusBar(store: ProjectStore, desktop: Desktop | null) {
  const saveText = element('span');
  const retry = element('button', { type: 'button', className: 'button button--plain' }, 'Reintentar');
  retry.addEventListener('click', () => void store.flush());
  // Se rellena al fallar, para que los lectores de pantalla lo anuncien al aparecer.
  const failure = element('span', { role: 'alert', className: 'status-bar__alert' });
  const save = element(
    'span',
    { className: 'status-bar__item', role: 'status' },
    saveText,
    failure,
  );
  // Sin región viva: el porcentaje cambia cada segundo y ya lo anuncia «Vídeo».
  const video = element('span', { className: 'status-bar__item status-bar__video numeric', hidden: true });
  const version = element('span', { className: 'status-bar__item' }, versionLabel(APP_VERSION, undefined));
  const bar = element(
    'footer',
    { className: 'status-bar', ariaLabel: 'Estado', hidden: true },
    save,
    retry,
    video,
    version,
  );

  const renderSave = () => {
    const { project, unsaved, saveFailed } = store.state;
    bar.classList.toggle('status-bar--warning', saveFailed);
    save.classList.toggle('status-bar__item--warning', saveFailed);
    retry.hidden = !saveFailed;
    saveText.textContent = saveFailed
      ? ''
      : !project
        ? ''
        : store.isNew
          ? 'Sin cambios'
          : unsaved
            ? 'Guardando…'
            : 'Guardado';
    const message = 'No se han podido guardar los últimos cambios. Exporta el proyecto para no perderlos.';
    if (saveFailed !== failure.hasChildNodes()) failure.replaceChildren(...(saveFailed ? [message] : []));
  };
  store.subscribe(renderSave);
  renderSave();

  if (desktop) {
    void desktop.appInfo().then(
      ({ version: number, date }) => {
        version.textContent = versionLabel(number, date);
      },
      (error) => console.error('No se ha podido leer la versión', error),
    );
    followVideo(desktop, (text) => {
      video.hidden = text === '';
      video.textContent = text;
    });
  }

  return {
    element: bar,
    /** Solo en las pantallas de un proyecto. */
    show(visible: boolean): void {
      bar.hidden = !visible;
    },
  };
}

/** Consulta el vídeo sin parar; tras uno que se haya visto en marcha, dice cómo ha acabado. */
function followVideo(desktop: Desktop, show: (text: string) => void): void {
  let seenRunning = false;
  const poll = async () => {
    let status: VideoStatus | null = null;
    try {
      status = await desktop.videoStatus();
    } catch (error) {
      console.error('No se ha podido consultar el vídeo', error);
    }
    if (status?.state === 'running') seenRunning = true;
    show(status && seenRunning ? describeVideo(status) : '');
    setTimeout(() => void poll(), status?.state === 'running' ? RUNNING_POLL_MS : IDLE_POLL_MS);
  };
  void poll();
}

function describeVideo(status: VideoStatus): string {
  switch (status.state) {
    case 'running': {
      // «Generando el vídeo: 42 %» ya dice de qué se trata; «Preparando el marcador», no.
      const progress = describeProgress(status);
      return /vídeo/i.test(progress) ? progress : `Vídeo · ${progress}`;
    }
    case 'done':
      return 'Vídeo terminado';
    case 'failed':
      return 'No se ha podido generar el vídeo';
    case 'cancelled':
      return 'Vídeo cancelado';
    case 'idle':
      return '';
  }
}
