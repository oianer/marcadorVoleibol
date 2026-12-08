// Cuándo una tecla es de la aplicación y no de lo que tiene el foco.

/**
 * Se está escribiendo o eligiendo algo, así que las teclas son del campo. El tiempo rápido y los
 * controles del reproductor no cuentan: allí actúan los atajos.
 */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof Element) || target.closest('.quick-time, .player')) return false;
  return target.closest('input, select, textarea, [contenteditable], .shortcut-settings') !== null;
}

/**
 * Para que pulsar un botón con el ratón no le dé el foco: si se lo quedara, `Espacio` lo volvería
 * a pulsar en lugar de reproducir o pausar. Con el teclado se enfocan como siempre.
 */
export function keepFocusOnClick(node: HTMLElement): void {
  node.addEventListener('mousedown', (event) => {
    if ((event.target as Element).closest('button, input[type=checkbox]')) event.preventDefault();
  });
}
