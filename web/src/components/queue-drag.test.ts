import { describe, expect, it } from 'vitest';
import {
  bindGrip,
  EDGE,
  finalPlace,
  insertionIndex,
  lineAt,
  MAX_SCROLL,
  QueueDrag,
  scrollSpeed,
  type DragFeedback,
  type DragHost,
  type DragRow,
  type DragView,
  type GripHandle,
} from './queue-drag';

const VIEW: DragView = { top: 0, bottom: 400, left: 0, right: 300 };

/** Cuatro filas de 50 con 10 de hueco: de 100 a 150, de 160 a 210, de 220 a 270 y de 280 a 330. */
const rows = (ids = ['a', 'b', 'c', 'd'], offset = 0): DragRow[] =>
  ids.map((id, index) => ({ id, top: 100 + offset + index * 60, bottom: 150 + offset + index * 60 }));

class FakeHost implements DragHost {
  offset = 0;
  ids = ['a', 'b', 'c', 'd'];
  bounds = VIEW;
  /** El panel entero: la zona que se desplaza más su cabecera. */
  panel: DragView = { top: -60, bottom: 400, left: 0, right: 300 };
  scrolled: number[] = [];
  shown: DragFeedback[] = [];
  cleared = 0;
  frames: (() => void)[] = [];
  cancelled: number[] = [];

  rows = () => rows(this.ids, this.offset);
  view = () => this.bounds;
  area = () => this.panel;
  scrollBy(dy: number) {
    this.scrolled.push(dy);
    this.offset -= dy;
  }
  show(feedback: DragFeedback) {
    this.shown.push(feedback);
  }
  clear() {
    this.cleared++;
  }
  requestFrame(callback: () => void) {
    this.frames.push(callback);
    return this.frames.length;
  }
  cancelFrame(handle: number) {
    this.cancelled.push(handle);
    this.frames[handle - 1] = () => {};
  }
  /** Ejecuta el último fotograma pedido. */
  tick() {
    this.frames.at(-1)?.();
  }
  get last() {
    return this.shown.at(-1);
  }
}

function setup() {
  const host = new FakeHost();
  const drops: [string, number][] = [];
  const drag = new QueueDrag(host, (id, place) => drops.push([id, place]));
  return { host, drag, drops };
}

describe('cálculo del destino', () => {
  it('cuenta las filas con el centro por encima del puntero', () => {
    expect(insertionIndex(rows(), 0)).toBe(0);
    expect(insertionIndex(rows(), 124)).toBe(0);
    expect(insertionIndex(rows(), 126)).toBe(1);
    expect(insertionIndex(rows(), 500)).toBe(4);
  });

  it('el puesto final descuenta la propia fila', () => {
    expect(finalPlace(3, 0)).toBe(0);
    expect(finalPlace(0, 4)).toBe(3);
    expect(finalPlace(0, 1)).toBe(0);
    expect(finalPlace(1, 1)).toBe(1);
    expect(finalPlace(1, 2)).toBe(1);
  });

  it('la línea queda entre filas, o en los extremos', () => {
    expect(lineAt(rows(), 0)).toBe(100);
    expect(lineAt(rows(), 1)).toBe(155);
    expect(lineAt(rows(), 4)).toBe(330);
  });

  it('el desplazamiento crece hacia el borde y es 0 en el centro', () => {
    expect(scrollSpeed(200, VIEW)).toBe(0);
    expect(scrollSpeed(EDGE, VIEW)).toBe(0);
    expect(scrollSpeed(VIEW.top + EDGE / 2, VIEW)).toBeLessThan(0);
    expect(scrollSpeed(VIEW.bottom - EDGE / 2, VIEW)).toBeGreaterThan(0);
    expect(scrollSpeed(-500, VIEW)).toBe(-MAX_SCROLL);
    expect(scrollSpeed(900, VIEW)).toBe(MAX_SCROLL);
  });
});

describe('QueueDrag', () => {
  it('del último al primero, con la línea antes de soltar', () => {
    const { host, drag, drops } = setup();
    expect(drag.start('d', 50, 300)).toBe(true);
    drag.move(50, 110);
    expect(host.last).toMatchObject({ id: 'd', line: 100, place: 0 });
    expect(drops).toEqual([]);
    drag.drop(50, 110);
    expect(drops).toEqual([['d', 0]]);
    expect(drag.active).toBe(false);
    expect(host.cleared).toBe(1);
  });

  it('del primero hacia abajo, al último', () => {
    const { host, drag, drops } = setup();
    drag.start('a', 50, 120);
    drag.move(50, 390);
    expect(host.last).toMatchObject({ line: 330, place: 3 });
    drag.drop(50, 390);
    expect(drops).toEqual([['a', 3]]);
  });

  it('la línea no sale de los que esperan, por mucho que se suba', () => {
    const { host, drag, drops } = setup();
    drag.start('c', 50, 240);
    drag.move(50, 5);
    expect(host.last).toMatchObject({ line: 100, place: 0 });
    drag.drop(50, 5);
    expect(drops).toEqual([['c', 0]]);
  });

  it('soltarlo en su sitio no pide nada', () => {
    const { drag, drops, host } = setup();
    drag.start('b', 50, 185);
    drag.move(50, 190);
    expect(host.last?.place).toBe(1);
    drag.drop(50, 190);
    expect(drops).toEqual([]);
    expect(drag.active).toBe(false);
  });

  it('soltar fuera de la lista cancela', () => {
    const { host, drag, drops } = setup();
    drag.start('d', 50, 300);
    drag.move(50, 120);
    drag.drop(500, 120);
    expect(drops).toEqual([]);
    expect(drag.active).toBe(false);
    expect(host.cleared).toBe(1);
  });

  it('soltar sobre la cabecera del panel también es dentro: queda el primero', () => {
    const { drag, drops } = setup();
    drag.start('c', 50, 240);
    drag.move(50, -30);
    drag.drop(50, -30);
    expect(drops).toEqual([['c', 0]]);
  });

  it('Esc cancela y todo vuelve a su sitio', () => {
    const { host, drag, drops } = setup();
    drag.start('d', 50, 300);
    drag.move(50, 120);
    drag.cancel();
    expect(drops).toEqual([]);
    expect(host.cleared).toBe(1);
    // Ya no hay arrastre: mover o soltar no hace nada.
    drag.move(50, 110);
    drag.drop(50, 110);
    expect(drops).toEqual([]);
  });

  it('no empieza con un trabajo que no espera', () => {
    const { drag, host } = setup();
    expect(drag.start('en-marcha', 50, 50)).toBe(false);
    expect(drag.active).toBe(false);
    expect(host.shown).toEqual([]);
  });

  it('no empieza otro mientras hay uno', () => {
    const { drag } = setup();
    expect(drag.start('a', 0, 120)).toBe(true);
    expect(drag.start('b', 0, 180)).toBe(false);
    expect(drag.jobId).toBe('a');
  });

  it('se desplaza solo cerca del borde y se para al alejarse', () => {
    const { host, drag } = setup();
    drag.start('a', 50, 120);
    drag.move(50, 390);
    expect(host.frames).toHaveLength(1);
    host.tick();
    host.tick();
    expect(host.scrolled.length).toBeGreaterThanOrEqual(2);
    expect(host.scrolled.every((step) => step > 0)).toBe(true);
    // Las filas se han movido: el destino se recalcula con el puntero quieto.
    const places = host.shown.map(({ place }) => place);
    expect(places.at(-1)).toBe(3);
    const before = host.scrolled.length;
    drag.move(50, 200);
    host.tick();
    expect(host.scrolled).toHaveLength(before);
  });

  it('al soltar o cancelar se anula el fotograma pendiente', () => {
    const { host, drag } = setup();
    drag.start('a', 50, 120);
    drag.move(50, 5);
    expect(host.frames).toHaveLength(1);
    drag.cancel();
    expect(host.cancelled).toEqual([1]);
    host.tick();
    expect(host.scrolled).toEqual([]);
  });
});

/** Un asa sin navegador: recibe eventos con las propiedades que usa el módulo. */
class FakeGrip extends EventTarget {
  captured: number[] = [];
  setPointerCapture(id: number) {
    this.captured.push(id);
  }
  fire(type: string, properties: Record<string, unknown> = {}) {
    const event = Object.assign(new Event(type, { cancelable: true }), properties);
    this.dispatchEvent(event);
    return event;
  }
}

const pointer = (x: number, y: number, extra: Record<string, unknown> = {}) => ({
  pointerId: 1,
  button: 0,
  clientX: x,
  clientY: y,
  ...extra,
});

describe('asa', () => {
  const grip = (id = 'd') => {
    const { host, drag, drops } = setup();
    const handle = new FakeGrip();
    bindGrip(handle as unknown as GripHandle, id, drag);
    return { handle, host, drag, drops };
  };

  it('pulsar, mover y soltar con el ratón', () => {
    const { handle, drag, drops, host } = grip();
    const down = handle.fire('pointerdown', pointer(50, 300));
    expect(down.defaultPrevented).toBe(true);
    expect(handle.captured).toEqual([1]);
    expect(drag.active).toBe(true);
    handle.fire('pointermove', pointer(50, 110));
    expect(host.last).toMatchObject({ place: 0 });
    handle.fire('pointerup', pointer(50, 110));
    handle.fire('lostpointercapture', pointer(50, 110));
    expect(drops).toEqual([['d', 0]]);
    expect(host.cleared).toBe(1);
  });

  it('con el dedo no se desplaza la página', () => {
    const { handle } = grip();
    expect(handle.fire('touchstart').defaultPrevented).toBe(true);
  });

  it('solo con el botón principal', () => {
    const { handle, drag } = grip();
    handle.fire('pointerdown', pointer(50, 300, { button: 2 }));
    expect(drag.active).toBe(false);
  });

  it('un trabajo que ya no espera no se arrastra', () => {
    const { handle, drag } = grip('en-marcha');
    handle.fire('pointerdown', pointer(50, 300));
    expect(drag.active).toBe(false);
    expect(handle.captured).toEqual([]);
  });

  it('otro puntero no interfiere', () => {
    const { handle, drops } = grip();
    handle.fire('pointerdown', pointer(50, 300));
    handle.fire('pointermove', pointer(50, 110, { pointerId: 2 }));
    handle.fire('pointerup', pointer(50, 110, { pointerId: 2 }));
    expect(drops).toEqual([]);
  });

  it('pointercancel y perder la captura cancelan', () => {
    for (const type of ['pointercancel', 'lostpointercapture']) {
      const { handle, drag, drops } = grip();
      handle.fire('pointerdown', pointer(50, 300));
      handle.fire('pointermove', pointer(50, 110));
      handle.fire(type, pointer(50, 110));
      expect(drag.active).toBe(false);
      expect(drops).toEqual([]);
    }
  });
});
