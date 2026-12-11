import { element } from './element';

export interface DialogOption<T extends string> {
  readonly value: T;
  readonly label: string;
  /** Variante de `components.css`: `button--filled`, `button--destructive`… */
  readonly className?: string;
}

/** Diálogo modal con varias respuestas. Cancelar (o Escape) es la respuesta por defecto. */
export function choiceDialog<T extends string>(
  message: string,
  options: readonly DialogOption<T>[],
): Promise<T | 'cancel'> {
  const cancel = element('button', { value: 'cancel', autofocus: true, className: 'button button--plain' }, 'Cancelar');
  const buttons = options.map(({ value, label, className = 'button--tinted' }) =>
    element('button', { value, className: `button ${className}` }, label),
  );
  const dialog = element(
    'dialog',
    {},
    element(
      'form',
      { method: 'dialog' },
      element('p', {}, message),
      element('div', { className: 'actions' }, cancel, ...buttons),
    ),
  );
  document.body.append(dialog);

  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(options.find(({ value }) => value === dialog.returnValue)?.value ?? 'cancel');
    });
    dialog.showModal();
  });
}
