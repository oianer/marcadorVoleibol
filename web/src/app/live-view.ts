import { confirmDialog } from '../components/confirm-dialog';
import { element } from '../components/element';
import { shareIcon, undoIcon, volleyballIcon } from '../components/icons';
import {
  addTimeout,
  closeSet,
  correctServe,
  formatCountdown,
  scorePoint,
  setBreakCountdown,
  startNextSet,
  timeoutCountdown,
  timeoutNeedsConfirmation,
  undoLast,
  viewLiveMatch,
  type LiveMatch,
  type LiveView,
} from '../domain/live-match';
import type { PerTeam, TeamId } from '../domain/project';
import { readableTextColor } from '../domain/readable-color';
import { LiveCloudClient } from '../services/live-cloud-client';
import { LiveMatchKeeper } from '../services/live-match-keeper';
import { LiveSync } from '../services/live-sync';
import { deviceId } from '../storage/device-id';
import type { LiveMatchRepository } from '../storage/live-match-repository';
import { createShareDialog, syncLabel } from './live-share';
import { createTakeControl } from './live-take-control';
import { followHash, HOME_HASH, liveHash } from './routes';

const TEAMS = ['A', 'B'] as const;
const other = (team: TeamId): TeamId => (team === 'A' ? 'B' : 'A');

/**
 * Pantalla de anotar (L1). Con `editKey` (el enlace de edición), si este dispositivo no anota el
 * partido, ofrece tomar el control (L4). `signal` se cancela al salir de la pantalla.
 */
export function createLiveView(
  live: LiveMatchRepository,
  matchId: string,
  editKey: string | null,
  signal: AbortSignal,
): HTMLElement {
  // Siempre en oscuro, con cualquier tema del sistema (D2).
  const root = element('div', { className: 'live theme-dark' });
  root.append(element('p', { className: 'live-message' }, 'Cargando el partido…'));
  const cloud = new LiveCloudClient();
  const device = deviceId();

  const score = (match: LiveMatch, notice = '') => {
    const keeper = new LiveMatchKeeper(live, match);
    const sync = new LiveSync(keeper, cloud, device);
    root.replaceChildren(...mount(keeper, sync, signal, notice));
    sync.start(signal);
  };

  live.get(matchId).then(
    (match) => {
      if (signal.aborted) return;
      const scoringHere = match && !match.cloud.lost && match.cloud.editKey === editKey;
      if (match && (editKey === null || scoringHere)) {
        score(match);
      } else if (editKey !== null) {
        root.replaceChildren(
          createTakeControl({ matchId, editKey, local: match ?? null, cloud, deviceId: device, live, signal, onTaken: score }),
        );
      } else {
        root.replaceChildren(notFound());
      }
    },
    (error) => {
      console.error('No se ha podido abrir el partido', error);
      if (signal.aborted) return;
      root.replaceChildren(
        message('No se ha podido leer el partido guardado en este dispositivo.'),
      );
    },
  );
  return root;
}

function message(text: string): HTMLElement {
  return element(
    'div',
    { className: 'live-message', role: 'alert' },
    element('p', {}, text),
    element('a', { className: 'button button--filled', href: HOME_HASH }, 'Volver al inicio'),
  );
}

function notFound(): HTMLElement {
  return message('Este partido no está guardado en este dispositivo.');
}

function mount(
  keeper: LiveMatchKeeper,
  sync: LiveSync,
  signal: AbortSignal,
  handOver: string,
): HTMLElement[] {
  const { teams } = keeper.match;

  const setLabel = element('h1', { className: 'live-set' });
  const setsLabel = element('strong', { className: 'live-result-score numeric' });
  const result = element(
    'div',
    { className: 'live-result' },
    element('span', { className: 'live-result-label' }, 'Resultado partido'),
    setsLabel,
  );
  const status = element('p', { className: 'live-status', role: 'status' });
  const share = element(
    'button',
    { type: 'button', className: 'button button--plain live-share' },
    shareIcon(),
    'Compartir',
  );
  share.addEventListener('click', () => createShareDialog(keeper, sync));
  const warning = element('p', { className: 'live-warning', role: 'alert' });
  const notice = element('p', { className: 'live-notice', role: 'status' }, handOver);

  const zone = (team: TeamId) => {
    const name = element('span', { className: 'live-name' }, teams[team].name);
    const points = element('span', { className: 'live-points numeric' });
    const serve = element('span', { className: 'live-serve' }, volleyballIcon(), 'Saque');
    const marks = element('span', { className: 'live-marks' });
    const score = element('button', { type: 'button', className: 'live-score' }, name, points, marks, serve);
    score.style.background = teams[team].color;
    score.style.color = readableTextColor(teams[team].color);
    score.addEventListener('click', () => change((match) => scorePoint(match, team)));

    const timeout = element('button', { type: 'button', className: 'button button--tinted live-timeout numeric' });
    timeout.addEventListener('click', () => void requestTimeout(team));

    const section = element('section', { className: 'live-team', ariaLabel: teams[team].name }, score, timeout);
    return { section, score, points, marks, serve, timeout };
  };
  const zones: PerTeam<ReturnType<typeof zone>> = { A: zone('A'), B: zone('B') };

  const bar = element('div', { className: 'live-bar' });

  const change = (apply: (match: LiveMatch) => LiveMatch) => {
    // Con el control en otro dispositivo, aquí ya no se anota.
    if (keeper.match.cloud.lost) return;
    keeper.apply(apply);
    notice.textContent = '';
    render();
    tick();
    // El guardado es asíncrono: si falla, se avisa cuando termina.
    void keeper.saved.then(showWarning);
    void sync.flush();
  };

  const showWarning = () => {
    warning.textContent = keeper.saveFailed
      ? 'No se ha podido guardar en este dispositivo. Sigue anotando: se reintentará con el siguiente cambio.'
      : sync.status === 'rejected'
        ? 'La nube no acepta este partido: el enlace no es válido o el partido ha caducado. Se sigue guardando en este dispositivo.'
        : '';
  };

  const showSync = () => {
    // Al reintentar sin red se mantiene el aviso, para que no parpadee.
    if (sync.status === 'sending') return;
    status.textContent = syncLabel(keeper.match, sync.status);
  };
  const stopListening = sync.onChange(() => {
    showSync();
    showWarning();
    // Al perder el control cambian los botones.
    if (keeper.match.cloud.lost) render();
  });
  signal.addEventListener('abort', stopListening);

  const requestTimeout = async (team: TeamId) => {
    if (timeoutNeedsConfirmation(keeper.match, team)) {
      const { set } = viewLiveMatch(keeper.match).state;
      const confirmed = await confirmDialog(
        `${teams[team].name} ya ha pedido los ${set?.rules.maxTimeouts} tiempos muertos de este set. ¿Registrar otro?`,
        'Registrar',
      );
      if (!confirmed) return;
    }
    change((match) => addTimeout(match, team));
  };

  const render = () => {
    const view = viewLiveMatch(keeper.match);
    const { state, phase } = view;
    const lost = keeper.match.cloud.lost !== null;
    // Entre sets ya se muestra el siguiente, a 0-0: lo empieza el primer punto.
    const set = phase === 'between_sets' ? null : state.set;
    setLabel.textContent = headline(view);
    setsLabel.textContent = `${state.setsWon.A} – ${state.setsWon.B}`;
    result.ariaLabel = `Resultado partido: ${teams.A.name} ${state.setsWon.A}, ${teams.B.name} ${state.setsWon.B}`;
    for (const team of TEAMS) {
      const { score, points, marks, serve } = zones[team];
      points.textContent = String(set?.score[team] ?? 0);
      score.disabled = lost || (phase !== 'playing' && phase !== 'between_sets');
      const serving = set?.serving === team && phase !== 'finished';
      serve.hidden = !serving;
      score.classList.toggle('serving', serving);

      const taken = set?.timeouts[team] ?? 0;
      const max = state.set?.rules.maxTimeouts ?? 2;
      marks.replaceChildren(
        element('span', {}, 'T. M.'),
        ...Array.from({ length: max }, (_, index) =>
          element('span', { className: index < taken ? 'live-mark used' : 'live-mark' }),
        ),
      );
      score.setAttribute(
        'aria-label',
        `Punto para ${teams[team].name}. Van ${points.textContent}. ${taken} de ${max} tiempos muertos pedidos.${serving ? ' Tiene el saque.' : ''}`,
      );
    }
    bar.replaceChildren(...(lost ? lostControls() : controls(view)));
    showSync();
  };

  // Cuentas atrás, solo informativas: la del tiempo muerto en su botón y la del descanso delante.
  const breakTitle = element('h2', {});
  const breakTime = element('p', { className: 'live-countdown numeric', role: 'timer' });
  const breakDialog = element(
    'dialog',
    { className: 'live-break' },
    breakTitle,
    breakTime,
    element(
      'form',
      { method: 'dialog' },
      element('button', { autofocus: true, className: 'button button--tinted' }, 'Cerrar'),
    ),
  );
  /** Descanso que ya se ha enseñado: una vez cerrado no vuelve a salir. */
  let shownBreak: string | null = null;

  const tick = () => {
    const now = Date.now();
    const lost = keeper.match.cloud.lost !== null;
    const playing = !lost && viewLiveMatch(keeper.match).phase === 'playing';
    const timeout = timeoutCountdown(keeper.match);
    for (const team of TEAMS) {
      const button = zones[team].timeout;
      const left = timeout?.team === team ? Math.min(timeout.endsAt - now, timeout.durationMs) : 0;
      const running = playing && left > 0;
      const text = running ? `Tiempo muerto ${formatCountdown(left)}` : 'Tiempo muerto';
      if (button.textContent !== text) button.textContent = text;
      button.classList.toggle('running', running);
      button.disabled = !playing || running;
    }

    const rest = setBreakCountdown(keeper.match);
    const left = rest && !lost ? Math.min(rest.endsAt - now, rest.durationMs) : 0;
    if (!rest || left <= 0) {
      if (breakDialog.open) breakDialog.close();
      return;
    }
    breakTime.textContent = formatCountdown(left);
    if (shownBreak !== rest.eventId && breakDialog.isConnected) {
      shownBreak = rest.eventId;
      const { setsWon } = viewLiveMatch(keeper.match).state;
      breakTitle.textContent = `Descanso · fin del set ${setsWon.A + setsWon.B}`;
      breakDialog.showModal();
    }
  };
  const timer = setInterval(tick, 250);
  signal.addEventListener('abort', () => clearInterval(timer));

  /** Otro dispositivo anota: se avisa y se ofrece seguirlo o volver a tomar el control. */
  const lostControls = (): HTMLElement[] => {
    const { id, cloud } = keeper.match;
    const discarded = cloud.lost?.discarded ?? 0;
    const text =
      'Otro dispositivo ha tomado el control: desde aquí ya no se anota.' +
      (discarded === 0
        ? ''
        : discarded === 1
          ? ' Se ha descartado 1 cambio que no se había enviado.'
          : ` Se han descartado ${discarded} cambios que no se habían enviado.`);
    return [
      element('p', { className: 'live-offer live-lost', role: 'alert' }, text),
      actions(
        ...(cloud.code
          ? [element('a', { className: 'button button--tinted', href: followHash(cloud.code) }, 'Seguir el partido')]
          : []),
        element(
          'a',
          { className: 'button button--tinted', href: liveHash(id, cloud.editKey) },
          'Volver a tomar el control',
        ),
      ),
    ];
  };

  const actions = (...buttons: HTMLElement[]) => element('div', { className: 'live-actions' }, ...buttons);

  const headline = ({ phase, state }: LiveView): string => {
    const number = state.set?.setNumber ?? 1;
    if (phase === 'finished') return 'Partido terminado';
    if (phase === 'set_won') return `Set ${number} terminado`;
    return `En curso: Set ${phase === 'between_sets' ? number + 1 : number}`;
  };

  const undo = () => {
    const button = element(
      'button',
      { type: 'button', className: 'button button--destructive live-undo' },
      undoIcon(),
      'Deshacer',
    );
    button.disabled = !viewLiveMatch(keeper.match).canUndo;
    button.addEventListener('click', () => change((match) => undoLast(match)));
    return button;
  };

  const controls = ({ phase, state, nextSet }: LiveView): HTMLElement[] => {
    const set = state.set;
    switch (phase) {
      case 'playing': {
        const serving = set?.serving ?? 'A';
        const toggle = element(
          'button',
          { type: 'button', className: 'button button--tinted live-serve-toggle' },
          `Saca ${teams[serving].name} · Cambiar`,
        );
        toggle.addEventListener('click', () => change((match) => correctServe(match, other(serving))));
        return [actions(undo(), toggle)];
      }
      case 'set_won': {
        const winner = state.setWinner ?? 'A';
        const close = element('button', { type: 'button', className: 'button button--filled' }, 'Cerrar set');
        close.addEventListener('click', () => change((match) => closeSet(match)));
        return [
          element(
            'p',
            { className: 'live-offer' },
            `Set ganado por ${teams[winner].name}, ${set?.score.A}-${set?.score.B}.`,
          ),
          actions(undo(), close),
        ];
      }
      case 'between_sets': {
        const serves = TEAMS.map((team) => {
          // La pregunta ya dice que es para el saque: basta el nombre, que así cabe.
          const button = element('button', { type: 'button', className: 'button button--filled' }, teams[team].name);
          button.ariaLabel = `Saca ${teams[team].name}`;
          button.addEventListener('click', () => change((match) => startNextSet(match, team)));
          return button;
        });
        const question = element('p', { className: 'live-question' }, '¿Quién saca?');
        question.ariaLabel = `Set ${nextSet}: ¿quién saca?`;
        const row = actions(undo(), question, ...serves);
        row.classList.add('live-choose');
        return [row];
      }
      case 'finished': {
        const winner = state.matchWinner ?? 'A';
        return [
          element(
            'p',
            { className: 'live-offer' },
            `${teams[winner].name} gana el partido ${state.setsWon[winner]}-${state.setsWon[other(winner)]}.`,
          ),
          actions(undo(), element('a', { className: 'button button--filled', href: HOME_HASH }, 'Volver')),
        ];
      }
    }
  };

  render();
  tick();
  return [
    element(
      'div',
      { className: 'live-top' },
      element('a', { className: 'button button--plain live-back', href: HOME_HASH }, '‹ Volver'),
      result,
      share,
    ),
    setLabel,
    element('div', { className: 'live-messages' }, status, warning, notice),
    element('div', { className: 'live-zones' }, zones.A.section, zones.B.section),
    bar,
    breakDialog,
  ];
}
