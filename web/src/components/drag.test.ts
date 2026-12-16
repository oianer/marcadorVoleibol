import { describe, expect, it, vi } from 'vitest';
import { DRAG_THRESHOLD, makeMovable, NUDGE_BIG_STEP, NUDGE_STEP, type Handle, type Movable } from './drag';

/** Un tirador sin navegador: recibe eventos con las propiedades que usa el módulo. */
class FakeHandle extends EventTarget {
  focused = 0;
  captured: number[] = [];
  focus() {
    this.focused++;
  }
  setPointerCapture(id: number) {
    this.captured.push(id);
  }
  fire(type: string, properties: Record<string, unknown> = {}) {
    const event = Object.assign(new Event(type, { cancelable: true }), properties);
    this.dispatchEvent(event);
    return event;
  }
}

function setup(overrides: Partial<Movable<string>> = {}) {
  const handle = new FakeHandle();
  const calls: unknown[][] = [];
  const log =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push([name, ...args]);
    };
  const cancel = makeMovable<string>(handle as unknown as Handle, {
    begin: () => 'origin',
    drag: log('drag'),
    drop: log('drop'),
    cancel: log('cancel'),
    nudge: log('nudge'),
    ...overrides,
  });
  return { handle, calls, cancel };
}

const down = (handle: FakeHandle, x = 0, y = 0, extra = {}) =>
  handle.fire('pointerdown', { pointerId: 1, button: 0, clientX: x, clientY: y, ...extra });
const move = (handle: FakeHandle, x: number, y: number, pointerId = 1) =>
  handle.fire('pointermove', { pointerId, clientX: x, clientY: y });

describe('arrastrar con el puntero', () => {
  it('pulsar y soltar sin moverse no es arrastrar', () => {
    const { handle, calls } = setup();
    down(handle);
    move(handle, DRAG_THRESHOLD - 1, 0);
    handle.fire('pointerup', { pointerId: 1 });
    expect(calls).toEqual([]);
    expect(handle.focused).toBe(1);
    expect(handle.captured).toEqual([1]);
  });

  it('pasado el umbral, mueve con lo desplazado desde que se pulsó, y al soltar lo da por bueno', () => {
    const { handle, calls } = setup();
    down(handle, 10, 20);
    move(handle, 10 + DRAG_THRESHOLD, 20);
    move(handle, 40, 50);
    handle.fire('pointerup', { pointerId: 1 });
    expect(calls).toEqual([
      ['drag', 'origin', DRAG_THRESHOLD, 0],
      ['drag', 'origin', 30, 30],
      ['drop'],
    ]);
  });

  it('con otro botón o sin poder empezar no hace nada', () => {
    const { handle, calls } = setup({ begin: vi.fn(() => null) });
    down(handle, 0, 0, { button: 2 });
    down(handle);
    move(handle, 50, 50);
    expect(calls).toEqual([]);
    expect(handle.focused).toBe(0);
  });

  it('ignora otros punteros', () => {
    const { handle, calls } = setup();
    down(handle);
    move(handle, 50, 50, 2);
    handle.fire('pointerup', { pointerId: 2 });
    expect(calls).toEqual([]);
  });

  it('Escape durante el arrastre vuelve al origen y no se da por soltado', () => {
    const { handle, calls } = setup();
    down(handle);
    move(handle, 50, 0);
    handle.fire('keydown', { key: 'Escape' });
    handle.fire('pointerup', { pointerId: 1 });
    expect(calls).toEqual([['drag', 'origin', 50, 0], ['cancel', 'origin']]);
  });

  it.each(['pointercancel', 'lostpointercapture'])('%s cancela el arrastre', (type) => {
    const { handle, calls } = setup();
    down(handle);
    move(handle, 50, 0);
    handle.fire(type);
    expect(calls.at(-1)).toEqual(['cancel', 'origin']);
  });

  it('cancelar sin arrastre en curso no hace nada', () => {
    const { handle, calls, cancel } = setup();
    handle.fire('lostpointercapture');
    cancel();
    expect(calls).toEqual([]);
  });

  it('la función devuelta cancela el arrastre en curso', () => {
    const { handle, calls, cancel } = setup();
    down(handle);
    move(handle, 50, 0);
    cancel();
    expect(calls.at(-1)).toEqual(['cancel', 'origin']);
  });

  it('con el dedo no se desplaza la página', () => {
    const { handle } = setup();
    expect(handle.fire('touchstart').defaultPrevented).toBe(true);
  });
});

describe('flechas', () => {
  const key = (handle: FakeHandle, name: string, extra = {}) =>
    handle.fire('keydown', { key: name, ...extra });

  it('mueven 0,5 y, con Mayús, 5', () => {
    const { handle, calls } = setup();
    expect(key(handle, 'ArrowUp').defaultPrevented).toBe(true);
    key(handle, 'ArrowRight', { shiftKey: true });
    key(handle, 'ArrowLeft');
    key(handle, 'ArrowDown', { shiftKey: true });
    expect(calls).toEqual([
      ['nudge', 0, -1, NUDGE_STEP],
      ['nudge', 1, 0, NUDGE_BIG_STEP],
      ['nudge', -1, 0, NUDGE_STEP],
      ['nudge', 0, 1, NUDGE_BIG_STEP],
    ]);
  });

  it('con Ctrl, Alt o Meta, o con otra tecla, siguen su curso', () => {
    const { handle, calls } = setup();
    for (const extra of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
      expect(key(handle, 'ArrowUp', extra).defaultPrevented).toBe(false);
    }
    expect(key(handle, 'a').defaultPrevented).toBe(false);
    expect(calls).toEqual([]);
  });

  it('si no hace nada, la flecha sigue su curso', () => {
    const { handle } = setup({ nudge: () => false });
    expect(key(handle, 'ArrowUp').defaultPrevented).toBe(false);
  });

  it('no se mueve con flechas mientras se arrastra', () => {
    const { handle, calls } = setup();
    down(handle);
    move(handle, 50, 0);
    key(handle, 'ArrowUp');
    expect(calls).toEqual([['drag', 'origin', 50, 0]]);
  });
});
