import { element } from './element';

/** Diálogo modal de confirmación. Cancelar (o Escape) es la respuesta por defecto. */
export function confirmDialog(message: string, confirmLabel: string): Promise<boolean> {
  const cancel = element('button', { value: 'cancel', autofocus: true }, 'Cancelar');
  const accept = element('button', { value: 'confirm', className: 'danger' }, confirmLabel);
  const dialog = element(
    'dialog',
    {},
    element(
      'form',
      { method: 'dialog' },
      element('p', {}, message),
      element('div', { className: 'actions' }, cancel, accept),
    ),
  );
  document.body.append(dialog);

  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'confirm');
    });
    dialog.showModal();
  });
}
