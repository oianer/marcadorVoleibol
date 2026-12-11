import { element } from '../components/element';
import { createLiveThemeToggle } from '../components/live-theme-toggle';
import { timeoutMarks } from '../components/timeout-marks';
import { normalizeReadCode } from '../domain/live-cloud';
import { formatAge } from '../domain/live-age';
import type { LiveSummary } from '../domain/live-summary';
import type { TeamId } from '../domain/project';
import { readableTextColor } from '../domain/readable-color';
import { LiveCloudClient } from '../services/live-cloud-client';
import { LiveFollower, type FollowState } from '../services/live-follower';
import { HOME_HASH } from './routes';

/** Cada cuánto se actualiza «actualizado hace…» entre consulta y consulta. */
const AGE_REFRESH_MS = 1_000;

/**
 * Seguir un partido por su código (L5). Consulta cada pocos segundos mientras la pantalla está
 * abierta; `signal` se cancela al salir.
 */
export function createFollowView(
  rawCode: string,
  signal: AbortSignal,
  cloud: LiveCloudClient = new LiveCloudClient(),
): HTMLElement {
  const code = normalizeReadCode(rawCode);
  const root = element('div', { className: 'follow' });
  // En claro salvo que se haya elegido oscuro, como al anotar (D5).
  const themeToggle = createLiveThemeToggle(signal);
  if (!code) {
    root.append(message('El código no es válido. Tiene 6 letras y números, por ejemplo K7M4QX.'));
    return root;
  }

  const follower = new LiveFollower(cloud, code);

  const render = () => {
    const state = follower.state;
    switch (state.kind) {
      case 'missing':
        root.replaceChildren(
          message(
            `No encontramos el partido ${code}. Revisa el código: puede que ya no esté disponible, porque los partidos se borran 30 días después de la última vez que se anotan.`,
          ),
        );
        return;
      case 'loading':
        root.replaceChildren(element('p', { className: 'follow-note', role: 'status' }, 'Cargando el partido…'));
        return;
      case 'waiting':
        root.replaceChildren(
          message(
            state.connection === 'offline'
              ? 'No tienes conexión. El partido se cargará en cuanto vuelva la red.'
              : 'No se puede cargar el partido ahora. Se reintentará solo.',
          ),
        );
        return;
      case 'live':
        root.replaceChildren(...board(state));
    }
  };

  /** «Actualizado hace…» y los avisos de conexión: lo único que cambia sin que lleguen datos. */
  const refreshStatus = () => {
    const state = follower.state;
    if (state.kind !== 'live') return;
    const status = root.querySelector<HTMLElement>('.follow-status');
    const connection = root.querySelector<HTMLElement>('.follow-connection');
    if (status) status.textContent = `Actualizado ${formatAge(Date.now() - Date.parse(state.summary.updatedAt))}`;
    if (connection) connection.textContent = connectionNotice(state);
  };

  const board = (state: Extract<FollowState, { kind: 'live' }>): HTMLElement[] => {
    const { summary } = state;
    document.title = `${summary.teams.A.name} – ${summary.teams.B.name}`;
    return [
      element(
        'div',
        { className: 'follow-top' },
        element('a', { className: 'button button--plain', href: HOME_HASH }, '‹ Inicio'),
        element('span', { className: 'follow-set' }, headline(summary)),
        element(
          'span',
          { className: 'follow-sets numeric' },
          `Sets ${summary.setsWon.A} – ${summary.setsWon.B}`,
        ),
        themeToggle,
        element('span', { className: 'follow-status', role: 'status' }),
      ),
      element('p', { className: 'follow-connection', role: 'alert' }),
      element('div', { className: 'follow-zones' }, zone(summary, 'A'), zone(summary, 'B')),
      ...bottom(summary),
    ];
  };

  const unlisten = follower.onChange(() => {
    render();
    refreshStatus();
  });
  const ticker = setInterval(refreshStatus, AGE_REFRESH_MS);
  signal.addEventListener('abort', () => {
    unlisten();
    clearInterval(ticker);
  });

  render();
  follower.start(signal);
  return root;
}

function connectionNotice(state: Extract<FollowState, { kind: 'live' }>): string {
  if (state.connection === 'offline') {
    return 'No tienes conexión: lo que ves puede no ser lo último. Se reintentará al volver la red.';
  }
  if (state.connection === 'unavailable') return 'No se puede actualizar ahora. Se reintentará solo.';
  return '';
}

function headline({ phase, setNumber, winner, teams }: LiveSummary): string {
  if (phase === 'finished') return winner ? `Partido terminado · gana ${teams[winner].name}` : 'Partido terminado';
  return phase === 'between_sets' ? `Set ${setNumber} terminado` : `Set ${setNumber}`;
}

function zone(summary: LiveSummary, team: TeamId): HTMLElement {
  const { name, color } = summary.teams[team];
  const serving = summary.serving === team && summary.phase !== 'finished';
  const taken = summary.timeouts[team];
  const max = summary.maxTimeouts ?? 2;
  const box = element(
    'section',
    { className: 'follow-team', ariaLabel: `${name}: ${summary.score[team]} puntos` },
    element('span', { className: 'follow-name' }, name),
    element('span', { className: 'follow-points numeric' }, String(summary.score[team])),
    element(
      'span',
      { className: 'follow-timeouts', role: 'img', ariaLabel: `${taken} de ${max} tiempos muertos pedidos` },
      ...timeoutMarks(taken, max),
    ),
  );
  if (serving) box.append(element('span', { className: 'follow-serve' }, 'Saque'));
  box.classList.toggle('serving', serving);
  box.style.background = color;
  box.style.color = readableTextColor(color);
  return box;
}

/** Con el partido terminado, el resultado de cada set; mientras se juega, los sets ya cerrados. */
function bottom(summary: LiveSummary): HTMLElement[] {
  const finished = summary.phase === 'finished';
  const results = summary.sets.map(({ score, winner }, index) =>
    element(
      'li',
      {},
      `Set ${index + 1}: ${score.A} – ${score.B}`,
      element('span', { className: 'muted' }, ` · ${summary.teams[winner].name}`),
    ),
  );
  if (results.length === 0) return [];
  return [
    element(
      'section',
      { className: 'follow-results', ariaLabel: finished ? 'Resultados por set' : 'Sets terminados' },
      element('h3', {}, finished ? 'Resultado final' : 'Sets terminados'),
      ...(finished ? [finalScore(summary)] : []),
      element('ul', { className: 'numeric' }, ...results),
    ),
  ];
}

function finalScore({ teams, setsWon }: LiveSummary): HTMLElement {
  return element(
    'p',
    { className: 'follow-final' },
    `${teams.A.name} ${setsWon.A} – ${setsWon.B} ${teams.B.name}`,
  );
}

function message(text: string): HTMLElement {
  return element(
    'div',
    { className: 'live-message' },
    element('p', { role: 'alert' }, text),
    element('a', { className: 'button button--filled', href: HOME_HASH }, 'Volver al inicio'),
  );
}
