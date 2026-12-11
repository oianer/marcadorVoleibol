import { confirmDialog } from '../components/confirm-dialog';
import { element } from '../components/element';
import { viewLiveMatch, type LiveMatch } from '../domain/live-match';
import { LiveCloudClient } from '../services/live-cloud-client';
import { availableMatches } from '../services/live-match-pruner';
import type { LiveMatchRepository } from '../storage/live-match-repository';
import { liveHash } from './routes';

/**
 * Los partidos que se anotan en este dispositivo, plegados, para continuarlos o eliminarlos (L1).
 * Sin ninguno no ocupa nada. Solo existe en el navegador. Los que ya no están en la nube no se
 * muestran: no se podrían seguir ni anotar.
 */
export function createLiveMatchList(
  live: LiveMatchRepository,
  signal: AbortSignal,
  cloud = new LiveCloudClient(),
): HTMLElement {
  const items = element('ul', { className: 'project-list ios-list' });
  // Se crea una sola vez: al eliminar un partido, la lista sigue desplegada.
  const previous = element(
    'details',
    { hidden: true },
    element('summary', { className: 'button button--tinted' }, 'Partidos anteriores'),
    items,
  );
  const status = element('p', { className: 'error', role: 'alert' });

  const refresh = async (checkCloud = false) => {
    try {
      const matches = checkCloud ? await availableMatches(live, cloud) : await live.list();
      if (signal.aborted) return;
      items.replaceChildren(...matches.map(matchItem));
      previous.hidden = matches.length === 0;
    } catch (error) {
      console.error('No se han podido leer los partidos en directo', error);
      status.textContent = 'No se han podido leer los partidos que anotas en este dispositivo.';
    }
  };

  const matchItem = (match: LiveMatch): HTMLElement => {
    const { phase, state } = viewLiveMatch(match);
    const result = phase === 'finished' ? 'terminado' : `set ${state.set?.setNumber ?? 1}`;
    const { code, lost } = match.cloud;
    const cloud = [code ? `código ${code}` : 'sin código todavía', ...(lost ? ['ya no lo anotas aquí'] : [])];
    const remove = element('button', { type: 'button', className: 'button button--destructive' }, 'Eliminar');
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
      { className: 'project-item' },
      element('h3', {}, title),
      element('p', { className: 'muted' }, [`Sets ${state.setsWon.A}–${state.setsWon.B}`, result, ...cloud].join(' · ')),
      element(
        'div',
        { className: 'actions' },
        element('a', { className: 'button button--filled', href: liveHash(match.id) }, lost ? 'Abrir' : 'Continuar'),
        remove,
      ),
    );
  };

  void refresh(true);

  return element('div', { className: 'live-matches' }, status, previous);
}
