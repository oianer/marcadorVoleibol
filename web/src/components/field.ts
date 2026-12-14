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

/** Etiqueta junto a su casilla o botón de opción. Las casillas se ven como interruptores. */
export function choice(input: HTMLInputElement, label: string): HTMLLabelElement {
  if (input.type === 'checkbox') {
    input.setAttribute('role', 'switch');
    input.classList.add('ios-switch');
  }
  return element('label', { className: 'choice' }, input, element('span', {}, label));
}

/** Controles relacionados bajo un mismo título, en fila. */
export function group(title: string, ...controls: HTMLElement[]): HTMLFieldSetElement {
  return element(
    'fieldset',
    { className: 'group' },
    element('legend', { className: 'group-title' }, title),
    ...controls,
  );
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

/**
 * Fila de una lista agrupada: la etiqueta a la izquierda y su control a la derecha. `variant` añade una
 * clase de `components.css`: `short` (campo estrecho en la misma línea), `date` (fecha u hora, con el ancho justo) o `aligned`
 * (etiqueta de ancho fijo).
 */
export function row(label: string, control: HTMLElement, variant?: 'short' | 'aligned' | 'date'): HTMLLabelElement {
  return element(
    'label',
    { className: variant ? `ios-row ios-row--field ios-row--${variant}` : 'ios-row ios-row--field' },
    element('span', { className: 'ios-row__label' }, label),
    control,
  );
}

/** Fila con la etiqueta encima y el campo debajo, a todo el ancho. */
export function stackedRow(label: string, control: HTMLElement): HTMLLabelElement {
  return element('label', { className: 'ios-row ios-row--stacked' }, element('span', {}, label), control);
}

/** Tarjeta de filas bajo su título. */
export function listGroup(title: string, ...rows: HTMLElement[]): HTMLFieldSetElement {
  return element(
    'fieldset',
    { className: 'ios-group' },
    element('legend', { className: 'ios-group__title' }, title),
    element('div', { className: 'ios-list' }, ...rows),
  );
}

/** Nota al pie de un grupo, en la misma sección que su lista. */
export function groupFooter(node: HTMLElement): HTMLElement {
  node.classList.add('ios-group__footer');
  return node;
}

export interface Segmented<T extends string> {
  readonly node: HTMLFieldSetElement;
  value: T;
}

/** Una entre pocas opciones: botones de opción con aspecto de control segmentado. */
export function segmented<T extends string>(
  legend: string,
  name: string,
  options: readonly (readonly [value: T, label: string])[],
  selected: T,
): Segmented<T> {
  const inputs = options.map(([value]) => Object.assign(radio(name, value === selected), { value }));
  const node = element(
    'fieldset',
    { className: 'ios-segmented' },
    element('legend', { className: 'visually-hidden' }, legend),
    ...options.map(([, label], index) => element('label', {}, inputs[index]!, label)),
  );
  return {
    node,
    get value() {
      return inputs.find((input) => input.checked)!.value as T;
    },
    set value(value: T) {
      for (const input of inputs) input.checked = input.value === value;
    },
  };
}

/** Fila con el título encima y, debajo, el control segmentado a todo el ancho. */
export function segmentedRow(label: string, control: Segmented<string>): HTMLElement {
  return element(
    'div',
    { className: 'ios-row ios-row--stacked' },
    // El control ya lleva su nombre para los lectores de pantalla.
    element('span', { ariaHidden: 'true' }, label),
    control.node,
  );
}
