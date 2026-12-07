import { element } from './element';

/** Control de formulario con su etiqueta encima. */
export function field(label: string, control: HTMLElement): HTMLLabelElement {
  return element('label', {}, element('span', {}, label), control);
}
