import { confirmDialog } from '../components/confirm-dialog';
import { element } from '../components/element';
import { field } from '../components/field';
import { viewLiveMatch, type LiveMatch } from '../domain/live-match';
import type { LiveMatchRepository } from '../storage/live-match-repository';
import { followHash, liveHash, LIVE_NEW_HASH } from './routes';

/**
 * Entradas al marcador en directo (L1): anotar un partido, seguir uno por su código y seguir
 * anotando los que ya hay en este dispositivo. Solo existe en el navegador.
 */
export function createLiveHome(live: LiveMatchRepository, signal: AbortSignal): HTMLElement {
  const list = element('section', { ariaLabel: 'Partidos que anotas en este dispositivo' });
  const status = element('p', { className: 'error', role: 'alert' });

  const refresh = async () => {
    try {
      const matches = await live.list();
      if (signal.aborted) return;
      list.replaceChildren(...(matches.length > 0 ? [matchList(matches)] : []));
    } catch (error) {
      console.error('No se han podido leer los partidos en directo', error);
      status.textContent = 'No se han podido leer los partidos que anotas en este dispositivo.';
    }
  };

  const matchList = (matches: LiveMatch[]): HTMLElement =>
    element(
      'div',
      {},
      element('h3', {}, 'Partidos anotados en este dispositivo'),
      element('ul', { className: 'project-list' }, ...matches.map(matchItem)),
    );

  const matchItem = (match: LiveMatch): HTMLElement => {
    const { phase, state } = viewLiveMatch(match);
    const result = phase === 'finished' ? 'terminado' : `set ${state.set?.setNumber ?? 1}`;
    const { code, lost } = match.cloud;
    const cloud = [code ? `código ${code}` : 'sin código todavía', ...(lost ? ['ya no lo anotas aquí'] : [])];
    const remove = element('button', { type: 'button', className: 'danger' }, 'Eliminar');
    const title = `${match.teams.A.name} – ${match.teams.B.name}`;
    remove.addEventListener('click', async () => {
      const confirmed = await confirmDialog(
        `¿Eliminar el partido «${title}» de este dispositivo? No se puede deshacer.`,
        'Eliminar',
      );
      if (!confirmed) return;
      status.textContent = '';
      try {
        await live.delete(match.id);
      } catch (error) {
        console.error('No se ha podido eliminar el partido', error);
        status.textContent = `No se ha podido eliminar «${title}».`;
      }
      await refresh();
    });
    return element(
      'li',
      { className: 'card' },
      element('h3', {}, title),
      element('p', { className: 'muted' }, [`Sets ${state.setsWon.A}–${state.setsWon.B}`, result, ...cloud].join(' · ')),
      element(
        'div',
        { className: 'actions' },
        element('a', { className: 'button primary', href: liveHash(match.id) }, lost ? 'Abrir' : 'Continuar'),
        remove,
      ),
    );
  };

  const code = element('input', { name: 'code', autocomplete: 'off', autocapitalize: 'characters' });
  const follow = element(
    'form',
    { className: 'card form' },
    field('Código del partido', code),
    element('button', {}, 'Seguir un partido'),
  );
  follow.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = code.value.trim().toUpperCase();
    if (value) location.hash = followHash(value);
  });

  void refresh();

  return element(
    'div',
    { className: 'live-home' },
    element('h2', {}, 'Marcador en directo'),
    element('p', {}, element('a', { className: 'button primary', href: LIVE_NEW_HASH }, 'Anotar un partido en directo')),
    follow,
    status,
    list,
  );
}
