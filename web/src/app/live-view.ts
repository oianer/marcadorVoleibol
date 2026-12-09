import { confirmDialog } from '../components/confirm-dialog';
import { element } from '../components/element';
import {
  addTimeout,
  closeSet,
  correctServe,
  scorePoint,
  startNextSet,
  timeoutNeedsConfirmation,
  undoLast,
  viewLiveMatch,
  type LiveMatch,
  type LiveView,
} from '../domain/live-match';
import type { PerTeam, TeamId } from '../domain/project';
import { readableTextColor } from '../domain/readable-color';
import { LiveMatchKeeper } from '../services/live-match-keeper';
import type { LiveMatchRepository } from '../storage/live-match-repository';
import { HOME_HASH } from './routes';

const TEAMS = ['A', 'B'] as const;
const other = (team: TeamId): TeamId => (team === 'A' ? 'B' : 'A');

/** Pantalla de anotar (L1). `signal` se cancela al salir de la pantalla. */
export function createLiveView(
  live: LiveMatchRepository,
  matchId: string,
  signal: AbortSignal,
): HTMLElement {
  const root = element('div', { className: 'live' });
  root.append(element('p', { className: 'live-message' }, 'Cargando el partido…'));

  live.get(matchId).then(
    (match) => {
      if (signal.aborted) return;
      root.replaceChildren(...(match ? mount(new LiveMatchKeeper(live, match)) : [notFound()]));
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
    element('a', { className: 'button', href: HOME_HASH }, 'Volver al inicio'),
  );
}

function notFound(): HTMLElement {
  return message('Este partido no está guardado en este dispositivo.');
}

function mount(keeper: LiveMatchKeeper): HTMLElement[] {
  const { teams } = keeper.match;

  const setLabel = element('span', { className: 'live-set' });
  const setsLabel = element('span', { className: 'live-sets' });
  const warning = element('p', { className: 'live-warning', role: 'alert' });

  const zone = (team: TeamId) => {
    const name = element('span', { className: 'live-name' }, teams[team].name);
    const points = element('span', { className: 'live-points' });
    const serve = element('span', { className: 'live-serve' }, 'Saque');
    const score = element('button', { type: 'button', className: 'live-score' }, name, points, serve);
    score.style.background = teams[team].color;
    score.style.color = readableTextColor(teams[team].color);
    score.addEventListener('click', () => change((match) => scorePoint(match, team)));

    const timeout = element('button', { type: 'button', className: 'live-timeout' });
    timeout.addEventListener('click', () => void requestTimeout(team));

    const section = element('section', { className: 'live-team', ariaLabel: teams[team].name }, score, timeout);
    return { section, score, points, serve, timeout };
  };
  const zones: PerTeam<ReturnType<typeof zone>> = { A: zone('A'), B: zone('B') };

  const bar = element('div', { className: 'live-bar' });

  const change = (apply: (match: LiveMatch) => LiveMatch) => {
    keeper.apply(apply);
    render();
    // El guardado es asíncrono: si falla, se avisa cuando termina.
    void keeper.saved.then(showWarning);
  };

  const showWarning = () => {
    warning.textContent = keeper.saveFailed
      ? 'No se ha podido guardar en este dispositivo. Sigue anotando: se reintentará con el siguiente cambio.'
      : '';
  };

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
    setLabel.textContent = headline(view);
    setsLabel.textContent = `Sets ${state.setsWon.A} – ${state.setsWon.B}`;
    for (const team of TEAMS) {
      const { score, points, serve, timeout } = zones[team];
      const playing = phase === 'playing';
      points.textContent = String(state.set?.score[team] ?? 0);
      score.disabled = !playing;
      score.setAttribute('aria-label', `Punto para ${teams[team].name}. Van ${points.textContent}`);
      const serving = state.set?.serving === team && phase !== 'finished';
      serve.hidden = !serving;
      score.classList.toggle('serving', serving);
      timeout.disabled = !playing;
      timeout.textContent = `Tiempo muerto ${state.set?.timeouts[team] ?? 0}/${state.set?.rules.maxTimeouts ?? 2}`;
    }
    bar.replaceChildren(...controls(view));
  };

  const headline = ({ phase, state }: LiveView): string => {
    const number = state.set?.setNumber ?? 1;
    if (phase === 'finished') return 'Partido terminado';
    return phase === 'between_sets' ? `Set ${number} terminado` : `Set ${number}`;
  };

  const undo = () => {
    const button = element('button', { type: 'button', className: 'live-undo' }, 'Deshacer');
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
          { type: 'button', className: 'live-serve-toggle' },
          `Saca ${teams[serving].name} · Cambiar`,
        );
        toggle.addEventListener('click', () => change((match) => correctServe(match, other(serving))));
        return [undo(), toggle];
      }
      case 'set_won': {
        const winner = state.setWinner ?? 'A';
        const close = element('button', { type: 'button', className: 'primary' }, 'Cerrar set');
        close.addEventListener('click', () => change((match) => closeSet(match)));
        return [
          element(
            'p',
            { className: 'live-offer' },
            `Set ganado por ${teams[winner].name}, ${set?.score.A}-${set?.score.B}.`,
          ),
          undo(),
          close,
        ];
      }
      case 'between_sets': {
        const serves = TEAMS.map((team) => {
          const button = element('button', { type: 'button', className: 'primary' }, `Saca ${teams[team].name}`);
          button.addEventListener('click', () => change((match) => startNextSet(match, team)));
          return button;
        });
        return [element('p', { className: 'live-offer' }, `Set ${nextSet}: ¿quién saca?`), undo(), ...serves];
      }
      case 'finished': {
        const winner = state.matchWinner ?? 'A';
        return [
          element(
            'p',
            { className: 'live-offer' },
            `${teams[winner].name} gana el partido ${state.setsWon[winner]}-${state.setsWon[other(winner)]}.`,
          ),
          undo(),
          element('a', { className: 'button primary', href: HOME_HASH }, 'Inicio'),
        ];
      }
    }
  };

  render();
  return [
    element(
      'div',
      { className: 'live-top' },
      element('a', { className: 'button', href: HOME_HASH }, '‹ Inicio'),
      setLabel,
      setsLabel,
    ),
    warning,
    element('div', { className: 'live-zones' }, zones.A.section, zones.B.section),
    bar,
  ];
}
