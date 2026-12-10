import { confirmDialog } from '../components/confirm-dialog';
import { element } from '../components/element';
import { choice, field, group, numberInput, radio, readNumber } from '../components/field';
import { redoIcon, undoIcon } from '../components/icons';
import { isTyping, keepFocusOnClick } from '../components/keyboard';
import { createPlayerPanel } from '../components/player-panel';
import { createShortcutSettings } from '../components/shortcut-settings';
import { appendEvent, clearEvents, createEvent, type NewEvent } from '../domain/event-list';
import { currentState, type MatchState } from '../domain/match-state';
import type { Project, Score, TeamId } from '../domain/project';
import { scoreboardState } from '../domain/scoreboard-svg';
import { findAction, type ShortcutAction } from '../domain/shortcuts';
import {
  hasTimeoutsLeft,
  isValidScore,
  nextSetNumber,
  proposeSet,
  validateSetStart,
  type SetStart,
} from '../domain/volleyball-rules';
import type { ProjectStore } from '../services/project-store';
import type { AppContext } from './app-context';

const TEAMS: readonly TeamId[] = ['A', 'B'];

type WithoutTime<E> = E extends NewEvent ? Omit<E, 'videoTimeMs'> : never;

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

  // --- Registro ---

  const problem = element('p', { className: 'error', role: 'alert' });

  /** Un campo con el foco se quedaría las teclas de los atajos. */
  const releaseFocus = () => {
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
  };

  const record = (event: WithoutTime<NewEvent>): void => {
    problem.textContent = '';
    // Sin vídeo abierto el tiempo queda pendiente y se completa después.
    const timed = { ...event, videoTimeMs: player?.timeMs ?? null } as NewEvent;
    store.updateEvents((project) => appendEvent(project, createEvent(timed)));
    releaseFocus();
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
    releaseFocus();
  };

  // --- Empezar de nuevo ---

  const eventCount = () => store.state.project!.events.length;

  /** Vacía la cronología; se puede deshacer. */
  const confirmStartOver = async () => {
    const message =
      `Se borrarán ${countEvents(eventCount())} de la cronología. ` +
      'Equipos, sets, diseños, portada y vídeo se conservan. «Deshacer» devuelve los eventos.';
    if (!(await confirmDialog(message, 'Empezar de nuevo'))) return;
    problem.textContent = '';
    store.updateEvents(clearEvents);
  };

  const startOverButton = button('Empezar de nuevo', () => void confirmStartOver());
  startOverButton.classList.add('danger');

  // --- Marcador ---

  const panels = { A: teamPanel('A'), B: teamPanel('B') };
  const heading = element('h3');
  const notice = element('p', { className: 'notice', role: 'status' });
  const serveButton = button('', changeServe);
  const undoLabel = element('span');
  const undoButton = button('', moveInHistory(() => store.undo()));
  undoButton.append(undoIcon(), undoLabel);
  const redoLabel = element('span');
  const redoButton = button('', moveInHistory(() => store.redo()));
  redoButton.append(redoIcon(), redoLabel);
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
  const serving = { A: radio('set-serving', false), B: radio('set-serving', false) };
  const accumulated = { score: scoreInputs(), timeouts: scoreInputs() };
  const startTitle = element('h3');
  const startError = element('p', { className: 'error', role: 'alert' });

  /** Empieza el set propuesto, con sus reglas, desde el marcador que se indique. */
  const startSet = (from: Pick<SetStart, 'score' | 'timeouts'>) => {
    if (!proposal) return;
    const { score, timeouts } = from;
    const payload: SetStart = {
      ...proposal,
      score,
      timeouts,
      serving: serving.A.checked ? 'A' : 'B',
    };
    const reasons = validateSetStart(payload);
    startError.textContent = reasons.join(' ');
    if (reasons.length === 0) record({ type: 'set_start', payload });
  };

  const startButton = button('', () => proposal && startSet(proposal));
  startButton.className = 'primary';
  const accumulatedButton = element('button', { className: 'primary' });
  const accumulatedForm = form(
    '',
    () => startSet({ score: accumulated.score.read(), timeouts: accumulated.timeouts.read() }),
    group('Marcador inicial', ...accumulated.score.nodes),
    group('Tiempos muertos ya pedidos', ...accumulated.timeouts.nodes),
    accumulatedButton,
  );
  accumulatedForm.id = 'set-accumulated';
  const accumulatedToggle = button('Empezar un set con puntos ya acumulados', () =>
    showAccumulated(accumulatedToggle.ariaExpanded !== 'true'),
  );
  accumulatedToggle.setAttribute('aria-controls', accumulatedForm.id);
  const showAccumulated = (open: boolean) => {
    accumulatedForm.hidden = !open;
    accumulatedToggle.ariaExpanded = String(open);
  };
  const startCard = element(
    'section',
    { className: 'card set-start', ariaLabel: 'Inicio de set' },
    startTitle,
    group('Saca', ...TEAMS.map((team) => choice(serving[team], teams[team].name))),
    startButton,
    accumulatedToggle,
    accumulatedForm,
    startError,
  );

  /** Solo al cambiar la propuesta: si no, se perdería lo que se esté escribiendo. */
  const showProposal = (next: SetStart | null) => {
    startCard.hidden = !next;
    if (JSON.stringify(next) === JSON.stringify(proposal)) return;
    proposal = next;
    startError.textContent = '';
    if (!next) return;
    const { setNumber, score, timeouts } = next;
    startTitle.textContent = `Set ${setNumber}`;
    startButton.textContent = `Empezar el set ${setNumber} desde ${score.A}-${score.B}`;
    accumulatedButton.textContent = `Empezar el set ${setNumber} con este marcador`;
    accumulated.score.write(score);
    accumulated.timeouts.write(timeouts);
    serving[next.serving].checked = true;
    showAccumulated(false);
  };

  // --- Estado del partido ---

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

  };

  const showShortcuts = () => {
    for (const team of TEAMS) {
      const key = shortcuts[`point${team}`];
      setShortcutLabel(panels[team].point, `Punto ${teams[team].name}`, key);
      const timeoutKey = shortcuts[`timeout${team}`];
      setShortcutLabel(panels[team].timeout, `Tiempo muerto ${teams[team].name}`, timeoutKey);
    }
    setShortcutLabel(serveButton, 'Cambiar saque', shortcuts.serve);
    setShortcutLabel(undoLabel, 'Deshacer', shortcuts.undo);
    setShortcutLabel(redoLabel, 'Rehacer', shortcuts.redo);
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
  signal.addEventListener('abort', unsubscribe);

  showMatch();
  showShortcuts();
  const teamPanels = element('div', { className: 'teams' }, panels.A.node, panels.B.node);
  const actionsCard = element(
    'div',
    { className: 'card' },
    element('div', { className: 'actions' }, undoButton, redoButton, serveButton, endSetButton, startOverButton),
    problem,
  );
  // Con el ratón, que `Espacio` siga siendo del vídeo.
  for (const node of [teamPanels, actionsCard, startCard]) keepFocusOnClick(node);

  return element(
    'div',
    { className: 'control-panel' },
    ...(playerPanel ? [playerPanel] : []),
    heading,
    teamPanels,
    notice,
    actionsCard,
    startCard,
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

function button(label: string, onClick: () => void): HTMLButtonElement {
  const node = element('button', { type: 'button' }, label);
  node.addEventListener('click', onClick);
  return node;
}

/** Texto de un botón con su tecla. No toca la página si no cambia. */
function setShortcutLabel(node: HTMLElement, label: string, key: string): void {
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
