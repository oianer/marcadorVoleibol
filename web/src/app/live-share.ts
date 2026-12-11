import { element } from '../components/element';
import { unsentChanges, type LiveMatch } from '../domain/live-match';
import type { LiveMatchKeeper } from '../services/live-match-keeper';
import type { LiveSync, SyncStatus } from '../services/live-sync';
import { followHash, liveHash } from './routes';

/**
 * Aviso de la pantalla de anotar: solo hay texto si la red falla y quedan cambios en cola. Que se
 * envíe bien no se anuncia, y perder el control o un enlace no válido tienen su propio mensaje.
 */
export function syncLabel(match: LiveMatch, status: SyncStatus): string {
  const pending = unsentChanges(match);
  if (status !== 'offline' || pending === 0) return '';
  return pending === 1
    ? 'Sin conexión · 1 cambio guardado, se enviará solo'
    : `Sin conexión · ${pending} cambios guardados, se enviarán solos`;
}

/** Dirección de la página con otro `#hash`. */
function pageLink(hash: string): string {
  return location.href.split('#')[0] + hash;
}

/**
 * Enlace y código del partido (`live-sharing`, «Partido sin cuentas»): el código para que lo
 * sigan las familias y el enlace de edición para el relevo. Si aún no hay código, se completa solo
 * en cuanto llega.
 */
export function createShareDialog(keeper: LiveMatchKeeper, sync: LiveSync): void {
  const content = element('div', { className: 'live-share-content' });
  const close = element('button', { value: 'close', autofocus: true, className: 'button button--tinted' }, 'Cerrar');
  const dialog = element(
    'dialog',
    { className: 'live-share-dialog' },
    element('form', { method: 'dialog' }, content, element('div', { className: 'actions' }, close)),
  );

  const render = () => {
    const { id, cloud } = keeper.match;
    const follow = cloud.code
      ? [
          element('p', { className: 'live-code' }, cloud.code),
          linkRow(pageLink(followHash(cloud.code)), 'Seguir el partido'),
        ]
      : [element('p', { className: 'muted' }, 'El código aparecerá en cuanto haya conexión.')];
    content.replaceChildren(
      element('h2', {}, 'Compartir el partido'),
      element('h3', {}, 'Para seguirlo'),
      element('p', {}, 'Con este código o este enlace se ve el marcador, pero no se puede anotar.'),
      ...follow,
      element('h3', {}, 'Para tomar el relevo'),
      element(
        'p',
        {},
        'Quien abra este enlace pasará a anotar y este dispositivo dejará de hacerlo. Pásalo solo a quien vaya a relevarte, y guárdalo: sin él nadie puede seguir anotando.',
      ),
      linkRow(pageLink(liveHash(id, cloud.editKey)), 'Anotar el partido'),
    );
  };

  const stop = sync.onChange(render);
  dialog.addEventListener('close', () => {
    stop();
    dialog.remove();
  });
  render();
  document.body.append(dialog);
  dialog.showModal();
}

/** El enlace, para copiarlo o compartirlo con las aplicaciones del móvil. */
function linkRow(url: string, title: string): HTMLElement {
  const input = element('input', { readOnly: true, value: url, ariaLabel: title });
  input.addEventListener('focus', () => input.select());
  const copy = element('button', { type: 'button', className: 'button button--tinted' }, 'Copiar');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url);
      copy.textContent = 'Copiado';
    } catch {
      // Sin permiso para el portapapeles: queda seleccionado para copiarlo a mano.
      input.focus();
      input.select();
    }
  });
  const buttons: HTMLElement[] = [copy];
  if (typeof navigator.share === 'function') {
    const share = element('button', { type: 'button', className: 'button button--tinted' }, 'Compartir');
    share.addEventListener('click', () => {
      navigator.share({ title, url }).catch(() => undefined);
    });
    buttons.push(share);
  }
  return element('div', { className: 'live-link' }, input, ...buttons);
}
