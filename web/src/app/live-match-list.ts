import { confirmDialog } from '../components/confirm-dialog';
import { element } from '../components/element';
import { downloadIcon, playIcon, shareIcon, trashIcon } from '../components/icons';
import { projectFromSavedMatch } from '../domain/live-import';
import { viewLiveMatch, type LiveMatch } from '../domain/live-match';
import { exportFileName } from '../export/export-project';
import { LiveCloudClient } from '../services/live-cloud-client';
import { availableMatches } from '../services/live-match-pruner';
import { createPackage, saveCopy } from '../services/save-copy';
import { loadTextMeasurer } from '../services/text-measurer';
import type { LiveMatchRepository } from '../storage/live-match-repository';
import { liveHash } from './routes';

const ZIP_TYPE = 'application/zip';

/**
 * Los partidos que se anotan en este dispositivo, plegados, para continuarlos, guardarlos o
 * eliminarlos (L1). Sin ninguno no ocupa nada. Solo existe en el navegador. Los que ya no están en la nube no se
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

  const shares = canShareFiles();

  const refresh = async (checkCloud = false) => {
    try {
      const matches = checkCloud ? await availableMatches(live, cloud) : await live.list();
      if (signal.aborted) return;
      // Sin las tipografías no se puede crear el archivo: así luego funciona sin conexión.
      if (matches.length > 0) loadTextMeasurer().catch(() => undefined);
      items.replaceChildren(...matches.map(matchItem));
      previous.hidden = matches.length === 0;
    } catch (error) {
      console.error('No se han podido leer los partidos en directo', error);
      status.textContent = 'No se han podido leer los partidos que anotas en este dispositivo.';
    }
  };

  const download = async (match: LiveMatch, title: string) => {
    status.textContent = '';
    try {
      await saveCopy(projectFromSavedMatch(match), null);
    } catch (error) {
      console.error('No se ha podido descargar el partido', error);
      status.textContent = `No se ha podido descargar «${title}».`;
    }
  };

  const downloadButton = (match: LiveMatch, title: string): HTMLElement => {
    const button = iconButton('Descargar', downloadIcon());
    button.addEventListener('click', async () => {
      button.disabled = true;
      await download(match, title);
      button.disabled = false;
    });
    return button;
  };

  const shareButton = (match: LiveMatch, title: string): HTMLElement => {
    const button = iconButton('Compartir', shareIcon());
    // Se prepara ya: iOS solo deja compartir justo después del toque.
    const file = zipFile(match);
    file.catch(() => undefined);
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await navigator.share({ files: [await file] });
      } catch (error) {
        // Cancelar el menú no es un fallo. Si el navegador rechaza el ZIP, al menos se descarga.
        if ((error as Error).name !== 'AbortError') await download(match, title);
      }
      button.disabled = false;
    });
    return button;
  };

  const matchItem = (match: LiveMatch): HTMLElement => {
    const { phase, state } = viewLiveMatch(match);
    const result = phase === 'finished' ? 'terminado' : `set ${state.set?.setNumber ?? 1}`;
    const { code, lost } = match.cloud;
    const cloud = [code ? `código ${code}` : 'sin código todavía', ...(lost ? ['ya no lo anotas aquí'] : [])];
    const remove = element(
      'button',
      { type: 'button', className: 'button button--destructive' },
      trashIcon(),
      'Eliminar',
    );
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
      element(
        'div',
        { className: 'live-matches__header' },
        element('h3', {}, title),
        ...(shares ? [shareButton(match, title)] : []),
        downloadButton(match, title),
      ),
      element('p', { className: 'muted' }, [`Sets ${state.setsWon.A}–${state.setsWon.B}`, result, ...cloud].join(' · ')),
      element(
        'div',
        { className: 'actions live-matches__actions' },
        element(
          'a',
          { className: 'button button--filled', href: liveHash(match.id) },
          playIcon(),
          lost ? 'Abrir' : 'Continuar',
        ),
        remove,
      ),
    );
  };

  void refresh(true);

  return element('div', { className: 'live-matches' }, status, previous);
}

/** Botón solo con icono; su nombre lo anuncia el lector de pantalla. */
function iconButton(label: string, icon: SVGSVGElement): HTMLButtonElement {
  const className = 'button button--tinted live-matches__icon';
  return element('button', { type: 'button', className, ariaLabel: label }, icon);
}

async function zipFile(match: LiveMatch): Promise<File> {
  const project = projectFromSavedMatch(match);
  return new File([await createPackage(project)], exportFileName(project), { type: ZIP_TYPE });
}

/** El menú del sistema, solo en móviles y tabletas: en un ordenador basta con descargar. */
function canShareFiles(): boolean {
  const probe = new File([''], 'partido.zip', { type: ZIP_TYPE });
  return matchMedia('(pointer: coarse)').matches && (navigator.canShare?.({ files: [probe] }) ?? false);
}
