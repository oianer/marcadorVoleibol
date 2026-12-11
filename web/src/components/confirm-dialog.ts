import { choiceDialog } from './choice-dialog';

/** Diálogo modal de confirmación. Cancelar (o Escape) es la respuesta por defecto. */
export async function confirmDialog(message: string, confirmLabel: string): Promise<boolean> {
  const options = [{ value: 'confirm', label: confirmLabel, className: 'button--destructive' }] as const;
  return (await choiceDialog(message, options)) === 'confirm';
}
