import { element } from './element';

/** Control de formulario con su etiqueta encima. */
export function field(label: string, control: HTMLElement): HTMLLabelElement {
  return element('label', {}, element('span', {}, label), control);
}

export function numberInput(
  value: number | undefined,
  min: number,
  max?: number,
): HTMLInputElement {
  return element('input', {
    type: 'number',
    min: String(min),
    ...(max !== undefined && { max: String(max) }),
    step: '1',
    inputMode: 'numeric',
    value: value === undefined ? '' : String(value),
  });
}

/** `NaN` si está vacío. */
export function readNumber(input: HTMLInputElement): number {
  return input.value === '' ? NaN : Number(input.value);
}

export function radio(name: string, checked: boolean): HTMLInputElement {
  return element('input', { type: 'radio', name, checked });
}

export function choice(input: HTMLInputElement, label: string): HTMLLabelElement {
  return element('label', { className: 'choice' }, input, element('span', {}, label));
}

/** Controles relacionados bajo un mismo título, en fila. */
export function group(title: string, ...controls: HTMLElement[]): HTMLElement {
  const node = element('div', { className: 'group', role: 'group', ariaLabel: title });
  node.append(element('span', { className: 'group-title' }, title), ...controls);
  return node;
}

/** Mensaje de error de un control: lo muestra y marca el control como no válido. */
export function errorMessage(id: string, control: HTMLElement) {
  const node = element('p', { id, className: 'error', role: 'alert' });
  control.setAttribute('aria-describedby', id);
  const show = (message: string) => {
    node.textContent = message;
    control.ariaInvalid = message ? 'true' : null;
  };
  return Object.assign(show, { node });
}
