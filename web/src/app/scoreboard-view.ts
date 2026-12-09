import { choiceDialog } from '../components/choice-dialog';
import { confirmDialog } from '../components/confirm-dialog';
import { describeEvent } from '../components/describe-event';
import { element } from '../components/element';
import { choice, errorMessage, field, group, numberInput, radio, readNumber } from '../components/field';
import { isTyping } from '../components/keyboard';
import { createPlayerPanel } from '../components/player-panel';
import { createShortcutSettings } from '../components/shortcut-settings';
import { checkEvents } from '../domain/event-issues';
import { appendEvent, clearEvents, createEvent, type NewEvent } from '../domain/event-list';
import { currentState, type MatchState } from '../domain/match-state';
import type { Project, Score, TeamId } from '../domain/project';
import { scoreboardState } from '../domain/scoreboard-svg';
import { findAction, type ShortcutAction } from '../domain/shortcuts';
import {
  adjustStopwatch,
  eventTime,
  IDLE_STOPWATCH,
  stopwatchTime,
  toggleStopwatch,
  type Stopwatch,
} from '../domain/stopwatch';
import { formatTime, parseTime } from '../domain/video-time';
import {
  hasTimeoutsLeft,
  isValidScore,
  MAX_TIMEOUTS,
  nextSetNumber,
  proposeSet,
  validateSetStart,
  type SetStart,
} from '../domain/volleyball-rules';
import type { ProjectStore } from '../services/project-store';
import type { AppContext } from './app-context';

const TEAMS: readonly TeamId[] = ['A', 'B'];

type WithoutTime<E> = E extends NewEvent ? Omit<E, 'videoTimeMs'> : never;

/** Por proyecto y hasta recargar la página: siguen en marcha al cambiar de sección (D4). */
const stopwatches = new Map<string, Stopwatch>();

/** Panel de control: registra lo que ocurre en el partido, con ratón o con teclado. */
export function createScoreboardView(
  store: ProjectStore,
  signal: AbortSignal,
  context: AppContext,
): HTMLElement {
  const { id: projectId, teams } = store.state.project!;
  const { player } = context;
  // Antes que nada: abre en el reproductor el vídeo de este proyecto.
  const playerPanel = player && createPlayerPanel(store, signal, player);
  let shortcuts = context.shortcuts.load();

  // --- Tiempo y registro ---

  const timeInput = element('input', {
    className: 'quick-time',
    autocomplete: 'off',
    spellcheck: false,
    placeholder: '1830',
  });
  const timeError = errorMessage('quick-time-error', timeInput);
  const problem = element('p', { className: 'error', role: 'alert' });
  const timeHint = element('p', { className: 'muted' });

  const focusTime = () => {
    // En pantallas táctiles abriría el teclado en pantalla con cada punto.
    if (matchMedia('(pointer: coarse)').matches) return;
    // Con el vídeo delante, anotar no debe desplazar la página.
    timeInput.focus({ preventScroll: player?.status === 'ready' });
  };

  const record = (event: WithoutTime<NewEvent>): void => {
    problem.textContent = '';
    const videoMs = player?.timeMs ?? null;
    const time = eventTime(timeInput.value, videoMs, stopwatch(), performance.now());
    if (!time.ok) {
      timeError(time.error);
      timeInput.focus();
      return;
    }
    const timed = { ...event, videoTimeMs: time.ms } as NewEvent;
    store.updateEvents((project) => appendEvent(project, createEvent(timed)));
    timeError('');
    timeInput.value = '';
    focusTime();
  };

  const state = (): MatchState => currentState(store.state.project!);

  const needsSetInPlay = (action: (current: MatchState) => void) => () => {
    const current = state();
    if (current.inPlay) action(current);
    else problem.textContent = `No hay ningún set en juego. ${howToContinue(current)}`;
  };

  const addPoint = (team: TeamId) =>
    needsSetInPlay(() => record({ type: 'point', team, payload: {} }));

  const askTimeout = (team: TeamId) =>
    needsSetInPlay(({ set }) => {
      if (hasTimeoutsLeft(set!, team)) record({ type: 'timeout', team, payload: {} });
      else problem.textContent = `A ${teams[team].name} no le quedan tiempos muertos en este set.`;
    });

  const changeServe = needsSetInPlay(({ set }) =>
    record({ type: 'serve_change', team: set!.serving === 'A' ? 'B' : 'A', payload: {} }),
  );

  const moveInHistory = (move: () => void) => () => {
    problem.textContent = '';
    move();
    focusTime();
  };

  timeInput.addEventListener('input', () => {
    timeError('');
    problem.textContent = '';
  });

  // --- Cronómetro ---

  const stopwatch = () => stopwatches.get(projectId) ?? IDLE_STOPWATCH;
  const setStopwatch = (value: Stopwatch) => {
    stopwatches.set(projectId, value);
    showStopwatch();
    focusTime();
  };
  const toggle = () => setStopwatch(toggleStopwatch(stopwatch(), performance.now()));

  const clock = element('div', { className: 'clock' });
  const toggleButton = button('', toggle);
  const resetButton = button('Poner a cero', () => void resetStopwatch());
  const adjustInput = element('input', { autocomplete: 'off', placeholder: '12:30' });
  const adjustError = errorMessage('stopwatch-adjust-error', adjustInput);
  const adjustForm = form(
    'stopwatch-adjust',
    () => {
      const parsed = parseTime(adjustInput.value);
      adjustError(parsed.ok ? '' : parsed.error);
      if (!parsed.ok) return;
      adjustInput.value = '';
      setStopwatch(adjustStopwatch(stopwatch(), parsed.ms, performance.now()));
    },
    field('Ajustar a', adjustInput),
    element('button', {}, 'Ajustar'),
  );

  const showStopwatch = () => {
    const current = stopwatch();
    const text = formatTime(stopwatchTime(current, performance.now()) ?? 0);
    if (clock.textContent !== text) clock.textContent = text;
    const label = { idle: 'Iniciar', paused: 'Reanudar', running: 'Pausar' }[current.status];
    setShortcutLabel(toggleButton, label, shortcuts.stopwatch);
    resetButton.disabled = current.status === 'idle';
  };

  // --- Empezar de nuevo ---

  const eventCount = () => store.state.project!.events.length;

  /** Vacía la cronología (se puede deshacer) y pone el cronómetro a cero, que no vuelve al deshacer (E2). */
  const startOver = () => {
    problem.textContent = '';
    store.updateEvents(clearEvents);
    setStopwatch(IDLE_STOPWATCH);
  };

  const confirmStartOver = async () => {
    const message =
      `Se borrarán ${countEvents(eventCount())} de la cronología y el cronómetro se pondrá a cero. ` +
      'Equipos, sets, diseños, presentación y vídeo se conservan. «Deshacer» devuelve los eventos.';
    if (await confirmDialog(message, 'Empezar de nuevo')) startOver();
    else focusTime();
  };

  /** Sin eventos no pregunta, como siempre (E3). */
  const resetStopwatch = async () => {
    const count = eventCount();
    if (count === 0) return setStopwatch(IDLE_STOPWATCH);
    const answer = await choiceDialog(
      `Hay ${countEvents(count)} en la cronología. ¿Pones a cero solo el cronómetro o empiezas de nuevo ` +
        'la anotación, borrándolos? «Deshacer» los devolvería.',
      [
        { value: 'stopwatch', label: 'Solo el cronómetro' },
        { value: 'startOver', label: 'Empezar de nuevo', className: 'danger' },
      ],
    );
    if (answer === 'stopwatch') setStopwatch(IDLE_STOPWATCH);
    else if (answer === 'startOver') startOver();
    else focusTime();
  };

  const startOverButton = button('Empezar de nuevo', () => void confirmStartOver());
  startOverButton.classList.add('danger');

  // --- Marcador ---

  const panels = { A: teamPanel('A'), B: teamPanel('B') };
  const heading = element('h3');
  const notice = element('p', { className: 'notice', role: 'status' });
  const lastEvent = element('p', { className: 'muted', role: 'status' });
  const serveButton = button('', changeServe);
  const undoButton = button('', moveInHistory(() => store.undo()));
  const redoButton = button('', moveInHistory(() => store.redo()));
  const endSetButton = button('Finalizar set', () => record({ type: 'set_end', payload: {} }));

  function teamPanel(team: TeamId) {
    const { name, colors } = teams[team];
    const score = element('p', { className: 'score' });
    const sets = element('p');
    const serving = element('p', { className: 'serving' }, '● Saque');
    const point = element('button', { type: 'button', className: 'point' });
    point.style.background = colors.primary;
    point.style.color = colors.text;
    point.addEventListener('click', addPoint(team));
    const timeouts = element('p');
    const timeout = button('', askTimeout(team));
    const node = element(
      'section',
      { ariaLabel: name },
      element('h4', {}, name),
      score,
      sets,
      timeouts,
      serving,
      point,
      timeout,
    );
    return { node, score, sets, serving, point, timeouts, timeout };
  }

  // --- Corrección ---

  const correction = scoreInputs();
  const correctionError = element('p', { className: 'error', role: 'alert' });
  const correctionDetails = element(
    'details',
    { className: 'card' },
    element('summary', {}, 'Corregir el marcador'),
    form(
      'form',
      () => {
        const score = correction.read();
        const current = state().set?.score;
        if (!isValidScore(score)) {
          correctionError.textContent = 'Los puntos deben ser números enteros mayores o iguales que 0.';
        } else if (score.A === current?.A && score.B === current.B) {
          correctionError.textContent = 'El marcador ya es ese.';
        } else {
          correctionError.textContent = '';
          record({ type: 'score_correction', payload: { score } });
        }
      },
      group('Nuevo marcador del set', ...correction.nodes),
      correctionError,
      element('button', {}, 'Corregir'),
    ),
  );

  // --- Inicio de set ---

  let proposal: SetStart | null = null;
  const start = {
    targetPoints: numberInput(undefined, 1),
    minLead: numberInput(undefined, 1),
    maxTimeouts: numberInput(undefined, 0, MAX_TIMEOUTS),
    score: scoreInputs(),
    timeouts: scoreInputs(),
    serving: { A: radio('set-serving', false), B: radio('set-serving', false) },
  };
  const startTitle = element('h3');
  const startError = element('p', { className: 'error', role: 'alert' });
  const startButton = element('button', { className: 'primary' });
  const startForm = form(
    'card form',
    () => {
      if (!proposal) return;
      const payload: SetStart = {
        ...proposal,
        targetPoints: readNumber(start.targetPoints),
        minLead: readNumber(start.minLead),
        maxTimeouts: readNumber(start.maxTimeouts),
        score: start.score.read(),
        timeouts: start.timeouts.read(),
        serving: start.serving.A.checked ? 'A' : 'B',
      };
      const reasons = validateSetStart(payload);
      startError.textContent = reasons.join(' ');
      if (reasons.length === 0) record({ type: 'set_start', payload });
    },
    startTitle,
    group('Saca', ...TEAMS.map((team) => choice(start.serving[team], teams[team].name))),
    group('Marcador inicial', ...start.score.nodes),
    group('Tiempos muertos ya pedidos', ...start.timeouts.nodes),
    group(
      'Reglas',
      field('Puntos', start.targetPoints),
      field('Diferencia', start.minLead),
      field('Tiempos muertos', start.maxTimeouts),
    ),
    startError,
    startButton,
  );

  /** Solo al cambiar la propuesta: si no, se perdería lo que se esté escribiendo. */
  const showProposal = (next: SetStart | null) => {
    startForm.hidden = !next;
    if (JSON.stringify(next) === JSON.stringify(proposal)) return;
    proposal = next;
    startError.textContent = '';
    if (!next) return;
    startTitle.textContent = `Set ${next.setNumber}`;
    startButton.textContent = `Empezar el set ${next.setNumber}`;
    start.targetPoints.value = String(next.targetPoints);
    start.minLead.value = String(next.minLead);
    start.maxTimeouts.value = String(next.maxTimeouts);
    start.score.write(next.score);
    start.timeouts.write(next.timeouts);
    start.serving[next.serving].checked = true;
  };

  // --- Presentación ---

  const howToContinue = ({ matchWinner, setWinner, closed }: MatchState): string => {
    if (matchWinner) return `El partido ha terminado: gana ${teams[matchWinner].name}.`;
    if (setWinner && !closed) return 'El set está ganado: finalízalo o empieza el siguiente más abajo.';
    return 'Empieza un set, más abajo, para sumar puntos.';
  };

  let shown: Project | null = null;
  let shownScore = '';
  const showMatch = () => {
    const { project } = store.state;
    // El almacén también avisa al terminar de guardar.
    if (!project || project.id !== projectId || project === shown) return;
    shown = project;

    const steps = checkEvents(project);
    const current = state();
    const { set, inPlay, setWinner, setsWon, matchWinner, closed } = current;
    const { score, timeouts, maxTimeouts } = scoreboardState(project, current);

    heading.textContent = set
      ? `Set ${set.setNumber} · a ${set.rules.targetPoints} puntos, diferencia de ${set.rules.minLead}`
      : 'El partido no ha empezado';
    for (const team of TEAMS) {
      const panel = panels[team];
      panel.score.textContent = String(score[team]);
      panel.sets.textContent = `Sets: ${setsWon[team]}`;
      panel.serving.style.visibility = inPlay && set?.serving === team ? 'visible' : 'hidden';
      panel.point.disabled = !inPlay;
      const left = Math.max(0, maxTimeouts - timeouts[team]);
      panel.timeouts.textContent = `Tiempos muertos disponibles: ${left}`;
      panel.timeout.disabled = !inPlay || left === 0;
    }
    const ended = set && setWinner ? `Set ${set.setNumber} para ${teams[setWinner].name}. ` : '';
    notice.textContent = inPlay ? '' : `${ended}${howToContinue(current)}`;

    serveButton.disabled = !inPlay;
    undoButton.disabled = !store.canUndo;
    redoButton.disabled = !store.canRedo;
    endSetButton.hidden = !setWinner || closed;
    startOverButton.disabled = project.events.length === 0;

    const scoreText = `${score.A}-${score.B}`;
    if (scoreText !== shownScore) {
      shownScore = scoreText;
      correction.write(score);
      correctionError.textContent = '';
    }
    correctionDetails.hidden = !set || closed;

    const setNumber = nextSetNumber(setsWon, project.rules.bestOf);
    showProposal(inPlay || matchWinner || !setNumber ? null : proposeSet(project, setNumber));

    const last = steps.at(-1);
    const pending = project.events.filter((event) => event.videoTimeMs === null).length;
    lastEvent.textContent = [
      last && `Último evento: ${describeEvent(last.event, project)}, ${describeTime(last.event)}.`,
      // Que falte el tiempo ya lo dice la descripción.
      ...(last?.issues ?? []).filter((i) => i.code !== 'time_missing').map((i) => `⚠ ${i.message}`),
      pending > 0 && `⚠ Eventos con el tiempo pendiente: ${pending}.`,
    ]
      .filter(Boolean)
      .join(' ');
  };

  const showShortcuts = () => {
    for (const team of TEAMS) {
      const key = shortcuts[`point${team}`];
      setShortcutLabel(panels[team].point, `Punto ${teams[team].name}`, key);
      const timeoutKey = shortcuts[`timeout${team}`];
      setShortcutLabel(panels[team].timeout, `Tiempo muerto ${teams[team].name}`, timeoutKey);
    }
    setShortcutLabel(serveButton, 'Cambiar saque', shortcuts.serve);
    setShortcutLabel(undoButton, 'Deshacer', shortcuts.undo);
    setShortcutLabel(redoButton, 'Rehacer', shortcuts.redo);
    showTimeSource();
    showStopwatch();
  };

  const stopwatchHint = element('p', { className: 'muted' });
  const showTimeSource = () => {
    const keys = `${shortcuts.pointA.toUpperCase()} o ${shortcuts.pointB.toUpperCase()}`;
    const watching = player?.status === 'ready';
    timeHint.textContent = watching
      ? `Pulsa ${keys}: se toma el momento del vídeo. Si escribes otro tiempo (1830 es 18:30), vale ese.`
      : `Escribe el tiempo que ves en el reproductor (1830 es 18:30) y pulsa ${keys}. ` +
        'Vacío, se usa el del cronómetro si lo has iniciado.';
    stopwatchHint.textContent = watching
      ? 'Con el vídeo abierto no se usa: los eventos toman el momento del vídeo.'
      : 'No está conectado al reproductor: inícialo, páusalo y ajústalo a la vez que el vídeo.';
  };

  // --- Teclado ---

  const actions: Record<ShortcutAction, () => void> = {
    pointA: addPoint('A'),
    pointB: addPoint('B'),
    timeoutA: askTimeout('A'),
    timeoutB: askTimeout('B'),
    undo: moveInHistory(() => store.undo()),
    redo: moveInHistory(() => store.redo()),
    serve: changeServe,
    stopwatch: toggle,
  };

  document.addEventListener(
    'keydown',
    (event) => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
      if (event.defaultPrevented || document.querySelector('dialog[open]')) return;
      if (isTyping(event.target)) return;
      const action = findAction(shortcuts, event.key);
      if (!action) return;
      event.preventDefault();
      // Mantener pulsada la tecla no debe sumar varios puntos.
      if (!event.repeat) actions[action]();
    },
    { signal },
  );

  const settings = createShortcutSettings(shortcuts, (changed) => {
    shortcuts = changed;
    showShortcuts();
    return context.shortcuts.save(changed);
  });

  const unsubscribe = store.subscribe(showMatch);
  const unsubscribePlayer = player?.subscribe(showTimeSource);
  const timer = setInterval(showStopwatch, 50);
  signal.addEventListener('abort', () => {
    unsubscribe();
    unsubscribePlayer?.();
    clearInterval(timer);
  });

  showMatch();
  showShortcuts();
  // Cuando ya esté en la página.
  queueMicrotask(focusTime);

  return element(
    'div',
    { className: 'control-panel' },
    ...(playerPanel ? [playerPanel] : []),
    heading,
    element('div', { className: 'teams' }, panels.A.node, panels.B.node),
    notice,
    element(
      'div',
      { className: 'card' },
      field('Tiempo del vídeo', timeInput),
      timeError.node,
      problem,
      timeHint,
      lastEvent,
      element(
        'div',
        { className: 'actions' },
        undoButton,
        redoButton,
        serveButton,
        endSetButton,
        startOverButton,
      ),
    ),
    startForm,
    element(
      'section',
      { className: 'card', ariaLabel: 'Cronómetro' },
      element('h3', {}, 'Cronómetro manual'),
      stopwatchHint,
      clock,
      element('div', { className: 'actions' }, toggleButton, resetButton),
      adjustForm,
      adjustError.node,
    ),
    correctionDetails,
    settings,
  );

  function scoreInputs() {
    const inputs = { A: numberInput(undefined, 0), B: numberInput(undefined, 0) };
    return {
      nodes: TEAMS.map((team) => field(teams[team].name, inputs[team])),
      read: (): Score => ({ A: readNumber(inputs.A), B: readNumber(inputs.B) }),
      write: (score: Score) => TEAMS.forEach((team) => (inputs[team].value = String(score[team]))),
    };
  }
}

function countEvents(count: number): string {
  return count === 1 ? '1 evento' : `${count} eventos`;
}

function describeTime({ videoTimeMs }: { readonly videoTimeMs: number | null }): string {
  return videoTimeMs === null ? 'con el tiempo pendiente' : `en ${formatTime(videoTimeMs)}`;
}

function button(label: string, onClick: () => void): HTMLButtonElement {
  const node = element('button', { type: 'button' }, label);
  node.addEventListener('click', onClick);
  return node;
}

/** Texto del botón con su tecla. No toca la página si no cambia. */
function setShortcutLabel(node: HTMLButtonElement, label: string, key: string): void {
  const text = key ? `${label} (${key.toUpperCase()})` : label;
  if (node.textContent !== text) node.textContent = text;
}

function form(className: string, onSubmit: () => void, ...children: HTMLElement[]) {
  const node = element('form', { className, noValidate: true }, ...children);
  node.addEventListener('submit', (event) => {
    event.preventDefault();
    onSubmit();
  });
  return node;
}
