import { choiceDialog } from '../components/choice-dialog';
import { element } from '../components/element';
import { listGroup, row, segmented, segmentedRow } from '../components/field';
import { filmIcon, folderIcon } from '../components/icons';
import { checkEvents } from '../domain/event-issues';
import { presentationWarnings } from '../domain/presentation';
import { hasTimeProblem, timelineProblems } from '../domain/timeline';
import { formatTime } from '../domain/video-time';
import {
  QUALITIES,
  type Desktop,
  type Quality,
  type VideoCheck,
  type VideoStatus,
} from '../services/desktop';
import type { ProjectStore } from '../services/project-store';
import { createPackage } from '../services/save-copy';
import { describeProgress } from '../services/video-progress';
import { chosenName, type VideoChoice, type VideoSettings } from '../storage/video-settings';
import type { AppContext } from './app-context';
import { timeProblemsHash } from './routes';

const POLL_MS = 500;

const QUALITY_LABELS: Record<Quality, readonly [label: string, description: string]> = {
  fast: ['Rápida', 'Tarda menos, con algo menos de calidad.'],
  balanced: ['Equilibrada', 'Buena calidad en un tiempo razonable. Recomendada.'],
  high: ['Alta', 'La mejor calidad. Tarda bastante más y ocupa más.'],
};

/** Generar el vídeo del proyecto con el marcador (G6). */
export function createVideoView(
  store: ProjectStore,
  signal: AbortSignal,
  { desktop, videos }: AppContext,
): HTMLElement {
  if (desktop && videos) return createGenerator(store, signal, desktop, videos);
  return element(
    'p',
    { className: 'card' },
    'El vídeo se genera con la aplicación de Windows. Exporta el proyecto desde la lista de proyectos e impórtalo en ella.',
  );
}

function createGenerator(
  store: ProjectStore,
  signal: AbortSignal,
  desktop: Desktop,
  videos: VideoSettings,
): HTMLElement {
  const project = store.state.project!;
  const problems = timelineProblems(project);
  const hasTimeProblems = checkEvents(project).some(hasTimeProblem);
  const presentationNotes = presentationWarnings(project);
  /** Del vídeo elegido; `null` si no hay o aún se está comprobando. */
  let check: VideoCheck | null = null;
  let checkFailed = false;
  let checks = 0;
  let status: VideoStatus = { state: 'idle' };
  /** Entre pulsar generar y que empiece. */
  let preparing = false;
  let polling = false;

  const button = (label: string, variant = 'button--tinted') =>
    element('button', { type: 'button', className: `button ${variant}` }, label);
  const alert = () => element('p', { className: 'error', role: 'alert' });

  const videoPath = element('p', { className: 'path-field' });
  const videoDetails = element('p', { className: 'ios-row muted' });
  const videoError = alert();
  const videoWarnings = element('ul', { className: 'warnings' });
  const chooseVideo = button('');

  const folderPath = element('p', { className: 'path-field' });
  const chooseFolder = button('');
  chooseFolder.append(folderIcon(), 'Cambiar carpeta…');
  // Puede cambiar desde la cabecera sin salir de aquí.
  const matchName = () => store.state.project!.match.name;
  const shownName = () => videos.get(project.id).name ?? matchName();
  const fileName = element('input', {
    ariaLabel: 'Nombre del vídeo',
    value: shownName(),
    autocomplete: 'off',
    spellcheck: false,
  });
  fileName.addEventListener('input', () =>
    remember({ name: chosenName(fileName.value, matchName()) }),
  );
  // Al salir del campo; antes estorbaría al escribir.
  fileName.addEventListener('change', () => {
    fileName.value = shownName();
  });
  const unsubscribe = store.subscribe(({ project: current }) => {
    if (current?.id === project.id && document.activeElement !== fileName) fileName.value = shownName();
  });
  signal.addEventListener('abort', unsubscribe);
  const quality = segmented(
    'Calidad',
    'quality',
    QUALITIES.map((value) => [value, QUALITY_LABELS[value][0]] as const),
    videos.get(project.id).quality,
  );
  const qualityNote = element('p', { className: 'ios-group__footer' });
  const describeQuality = () => {
    qualityNote.textContent = QUALITY_LABELS[quality.value][1];
  };
  describeQuality();
  quality.node.addEventListener('change', () => {
    describeQuality();
    remember({ quality: quality.value });
  });

  const missing = element('ul', { className: 'warnings' });
  const showProblemEvents = element(
    'a',
    { className: 'button button--tinted', href: timeProblemsHash(project.id) },
    'Ver esos eventos en la cronología',
  );
  showProblemEvents.hidden = !hasTimeProblems;
  const presentationList = element('ul', { className: 'warnings' });
  const error = alert();
  const progressText = element('p');
  const progressBar = element('progress', { max: 1, ariaLabel: 'Progreso del vídeo' });
  const outcome = element('p', { role: 'status' });
  const notices = element('ul', { className: 'warnings' });
  /** El progreso mientras dura y, al acabar, cómo ha ido. */
  const result = element('div', { className: 'card video-result' });
  const generate = button('Generar vídeo', 'button--filled');
  const cancel = button('Cancelar', 'button--destructive');
  const openFolder = button('Abrir carpeta');
  result.append(progressText, progressBar, outcome, notices);

  const attempt = async (message: string, action: () => Promise<void>) => {
    try {
      await action();
    } catch (cause) {
      console.error(message, cause);
      error.textContent = message;
    }
  };

  const remember = (change: Partial<VideoChoice>) => {
    error.textContent = '';
    void attempt('No se ha podido guardar lo elegido; se olvidará al cerrar.', () =>
      videos.set(project.id, change),
    );
    render();
  };

  const targetFolder = () => videos.get(project.id).folder ?? check?.folder ?? null;

  /** Lo que impide generar el vídeo. */
  const whatIsMissing = (): string[] => {
    if (!videos.get(project.id).video) return [...problems, 'Falta elegir el vídeo del partido.'];
    if (check && !check.found) return [...problems, 'Falta volver a elegir el vídeo del partido.'];
    if (check?.errors.length) return [...problems, 'El vídeo elegido no se puede usar.'];
    return problems;
  };

  const describeCheck = (): string => {
    if (check) return describeVideo(check);
    return videos.get(project.id).video && !checkFailed ? 'Comprobando el vídeo…' : '';
  };

  const describeCheckError = (): string => {
    if (checkFailed) return 'No se ha podido comprobar el vídeo. Elígelo de nuevo.';
    if (!check) return '';
    return check.found
      ? check.errors.join('\n')
      : 'El vídeo ya no está ahí. Si lo has movido o le has cambiado el nombre, elígelo de nuevo.';
  };

  const renderChoices = () => {
    const { video } = videos.get(project.id);
    videoPath.textContent = video ?? 'Sin elegir.';
    videoDetails.textContent = describeCheck();
    show(videoError, describeCheckError());
    showItems(videoWarnings, check?.warnings ?? []);
    const label = video ? 'Elegir otro vídeo…' : 'Elegir vídeo…';
    // Solo si cambia, para no quitarle un clic mientras se consulta el progreso.
    if (chooseVideo.textContent !== label) chooseVideo.replaceChildren(filmIcon(), label);
    folderPath.textContent = targetFolder() ?? 'La del vídeo.';
    chooseFolder.disabled = !video;
  };

  const renderProcess = () => {
    const running = status.state === 'running' ? status : null;
    const lacking = whatIsMissing();
    showItems(missing, lacking);
    showItems(presentationList, presentationNotes);
    generate.disabled = preparing || running !== null || lacking.length > 0 || !check;
    cancel.hidden = !running;
    cancel.disabled = running?.cancelling ?? false;

    progressBar.hidden = !running && !preparing;
    if (running && running.fraction !== null && !running.cancelling) {
      progressBar.value = running.fraction;
    } else {
      // Sin valor se ve en marcha, sin decir cuánto falta.
      progressBar.removeAttribute('value');
    }
    const other = running && running.projectId !== project.id ? `«${running.name}». ` : '';
    const preparation = preparing ? 'Preparando el vídeo…' : '';
    progressText.textContent = running ? other + describeProgress(running) : preparation;
  };

  /** Se ve en el proyecto al que pertenece. */
  const renderOutcome = () => {
    const ended =
      status.state !== 'idle' && status.projectId === project.id && !preparing ? status : null;
    show(outcome, ended ? describeOutcome(ended) : '');
    outcome.className = ended?.state === 'failed' ? 'error' : '';
    result.hidden = status.state !== 'running' && !preparing && !ended;
    showItems(notices, ended?.state === 'done' ? ended.notices : []);
    openFolder.hidden = ended?.state !== 'done';
  };

  const render = () => {
    renderChoices();
    renderProcess();
    renderOutcome();
  };

  const checkVideo = async () => {
    const { video } = videos.get(project.id);
    const checking = ++checks;
    check = null;
    checkFailed = false;
    render();
    if (!video) return;
    let result: VideoCheck | null = null;
    try {
      result = await desktop.checkVideo(video);
    } catch (cause) {
      console.error('No se ha podido comprobar el vídeo', cause);
    }
    // Mientras tanto se ha podido elegir otro.
    if (checking !== checks) return;
    check = result;
    checkFailed = result === null;
    render();
  };

  /** Sigue el proceso mientras dure y se esté en esta vista. */
  const poll = async () => {
    if (polling) return;
    polling = true;
    await attempt('No se ha podido consultar el progreso del vídeo.', async () => {
      while (!signal.aborted) {
        status = await desktop.videoStatus();
        render();
        if (status.state !== 'running') break;
        await new Promise((resolve) => setTimeout(resolve, POLL_MS));
      }
    });
    polling = false;
  };

  /** Devuelve `false` si no se puede o el usuario no quiere seguir. */
  const prepareAndStart = async (): Promise<boolean> => {
    const { video, quality, name } = videos.get(project.id);
    const folder = targetFolder();
    if (!video || !folder) return false;
    // La última versión: el nombre ha podido cambiar.
    const zip = await createPackage((await store.get(project.id)) ?? project);
    const prepared = await desktop.prepareVideo(project.id, zip, { video, folder, quality, name });
    if (prepared.id === null) {
      error.textContent = prepared.errors.join('\n');
      return false;
    }
    if (prepared.warnings.length > 0) {
      const message = `Antes de empezar:\n\n${prepared.warnings.join('\n\n')}`;
      if (!(await askToContinue(message))) return false;
    }
    await desktop.startVideo(prepared.id);
    return true;
  };

  generate.addEventListener('click', async () => {
    let started = false;
    preparing = true;
    error.textContent = '';
    render();
    await attempt('No se ha podido empezar a generar el vídeo.', async () => {
      started = await prepareAndStart();
    });
    preparing = false;
    if (started) await poll();
    else render();
  });

  chooseVideo.addEventListener('click', () =>
    attempt('No se ha podido elegir el vídeo.', async () => {
      const chosen = await desktop.chooseVideo(videos.get(project.id).video);
      if (chosen === null) return;
      remember({ video: chosen });
      await checkVideo();
    }),
  );
  chooseFolder.addEventListener('click', () =>
    attempt('No se ha podido elegir la carpeta.', async () => {
      const chosen = await desktop.chooseFolder(targetFolder());
      if (chosen !== null) remember({ folder: chosen });
    }),
  );
  cancel.addEventListener('click', () =>
    attempt('No se ha podido cancelar.', async () => {
      await desktop.cancelVideo();
      await poll();
    }),
  );
  openFolder.addEventListener('click', () =>
    attempt('No se ha podido abrir la carpeta.', () => desktop.openResultFolder()),
  );
  void checkVideo();
  void poll();

  return element(
    'div',
    { className: 'video-view' },
    listGroup(
      'Vídeo del partido',
      element('div', { className: 'ios-row video-file' }, videoPath, chooseVideo),
      videoDetails,
      videoError,
      videoWarnings,
    ),
    element(
      'div',
      {},
      listGroup(
        'Vídeo con marcador',
        element('div', { className: 'ios-row video-file' }, rowLabel('Carpeta de destino', folderPath), chooseFolder),
        row('Nombre del vídeo', element('span', { className: 'video-name' }, fileName, element('span', {}, '.mp4'))),
        segmentedRow('Calidad', quality),
      ),
      qualityNote,
    ),
    element(
      'div',
      { className: 'generate' },
      missing,
      showProblemEvents,
      presentationList,
      result,
      error,
      element('div', { className: 'actions' }, generate, cancel, openFolder),
    ),
  );
}

/** El nombre de lo que se muestra, encima de su valor. */
function rowLabel(label: string, value: HTMLElement): HTMLElement {
  return element('div', { className: 'video-folder' }, element('span', {}, label), value);
}

/** Sin repetir el mismo, que los lectores de pantalla volverían a anunciar. */
function show(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

function showItems(list: HTMLElement, texts: readonly string[]): void {
  list.replaceChildren(...texts.map((text) => element('li', {}, text)));
}

function describeVideo({ width, height, durationMs }: VideoCheck): string {
  if (width === null || height === null || durationMs === null) return '';
  return `${width}×${height} · ${formatTime(durationMs).split('.')[0]}`;
}

function describeOutcome(status: Exclude<VideoStatus, { state: 'idle' }>): string {
  switch (status.state) {
    case 'running':
      return '';
    case 'done':
      return `Vídeo terminado: ${status.path}`;
    case 'cancelled':
      return 'Cancelado. No se ha guardado ningún archivo.';
    case 'failed':
      return `No se ha podido generar el vídeo. ${status.error}`;
  }
}

async function askToContinue(message: string): Promise<boolean> {
  const choices = [{ value: 'yes', label: 'Continuar', className: 'button--filled' }] as const;
  return (await choiceDialog(message, choices)) === 'yes';
}
