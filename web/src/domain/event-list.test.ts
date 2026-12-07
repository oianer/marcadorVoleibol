import { describe, expect, it } from 'vitest';
import {
  createEvent,
  idsFrom,
  insertEvent,
  moveEvent,
  removeEvents,
  replaceEvent,
  shiftEvents,
  sortByTime,
  type EventList,
} from './event-list';
import { correction, logOf, point, points, record, s, setEnd, setStart } from './match-log.testing';
import { currentState, type MatchLog } from './match-state';
import type { MatchEvent } from './project';

const types = (events: EventList) => events.map(({ type }) => type);
const times = (events: EventList) => events.map(({ videoTimeMs }) => videoTimeMs);
const after = (log: MatchLog, events: EventList) => currentState({ ...log, events });
const at = (log: MatchLog, index: number): MatchEvent => {
  const event = log.events[index];
  if (!event) throw new Error(`No hay evento ${index}`);
  return event;
};
const start24 = setStart({ score: s(24, 23) });
const closed = () => record(logOf([start24]), point('A', 5000));

describe('registrar', () => {
  it('crea eventos con identificador único y fecha', () => {
    const now = new Date('2026-05-01T10:00:00Z');
    const create = () => createEvent({ type: 'set_end', videoTimeMs: null, payload: {} }, now);
    expect(create().recordedAt).toBe(now.toISOString());
    expect(create().id).not.toBe(create().id);
  });

  it('el punto que cierra el set añade su final en el mismo instante', () => {
    expect(types(closed().events)).toEqual(['set_start', 'point', 'set_end']);
    expect(at(closed(), 2).videoTimeMs).toBe(5000);
    expect(currentState(closed())).toMatchObject({ closed: true, setsWon: s(1, 0) });
  });

  it('también la corrección que lo cierra, pero no un punto cualquiera', () => {
    expect(types(record(logOf([start24]), correction(25, 23)).events).at(-1)).toBe('set_end');
    expect(record(logOf([start24]), point('B')).events).toHaveLength(2);
  });

  it('vuelve a cerrar un set cuyo final había quedado sin efecto', () => {
    const log = record(logOf([start24, setEnd()]), point('A'));
    expect(types(log.events)).toEqual(['set_start', 'set_end', 'point', 'set_end']);
    expect(currentState(log).closed).toBe(true);
  });
});

describe('insertar', () => {
  it('coloca el evento y recalcula lo posterior', () => {
    const log = logOf([setStart(), ...points('AA')]);
    const event = point('B');
    const events = insertEvent(log, 2, event);
    expect(events[2]).toBe(event);
    expect(after(log, events).set?.score).toEqual(s(2, 1));
    expect(log.events).toHaveLength(3);
  });

  it('cierra un set intermedio que pasa a estar ganado, una sola vez', () => {
    const log = logOf([start24, setStart({ setNumber: 2 }), point('B')]);
    const events = insertEvent(log, 1, point('A', 7));
    expect(types(events)).toEqual(['set_start', 'point', 'set_end', 'set_start', 'point']);
    expect(events[2]?.videoTimeMs).toBe(7);
    expect(after(log, events).setsWon).toEqual(s(1, 0));
  });

  it('no repite el final si ya hay uno que sirve', () => {
    const log = closed();
    expect(types(insertEvent(log, 1, point('A')))).toEqual(['set_start', 'point', 'point', 'set_end']);
  });
});

describe('editar', () => {
  it('cambiar el tiempo no altera el orden', () => {
    const log = logOf([setStart(), point('A', 10), point('B', 20)]);
    const events = replaceEvent(log, { ...at(log, 1), videoTimeMs: 99 });
    expect(times(events)).toEqual([0, 99, 20]);
  });

  it('cambiar el equipo recalcula el marcador', () => {
    const log = logOf([setStart(), ...points('AA')]);
    const events = replaceEvent(log, { ...point('B'), id: at(log, 1).id });
    expect(after(log, events).set?.score).toEqual(s(1, 1));
  });

  it('el final de set acompaña al evento que lo cierra', () => {
    const log = closed();
    expect(times(replaceEvent(log, { ...at(log, 1), videoTimeMs: 6000 }))).toEqual([0, 6000, 6000]);
    const moved = { ...log, events: replaceEvent(log, { ...at(log, 2), videoTimeMs: 9000 }) };
    expect(times(replaceEvent(moved, { ...at(moved, 1), videoTimeMs: 6000 }))).toEqual([0, 6000, 9000]);
  });

  it('rechaza un evento que no existe', () => {
    expect(() => replaceEvent(closed(), point('A'))).toThrow('No existe');
  });
});

describe('eliminar', () => {
  it('un punto intermedio recalcula marcador, saque y sets posteriores', () => {
    const log = record(logOf([setStart({ score: s(23, 23) })]), ...points('AA'));
    expect(currentState(log).setsWon).toEqual(s(1, 0));
    const events = removeEvents(log, [at(log, 1).id]);
    expect(after(log, events)).toMatchObject({ set: { score: s(24, 23) }, setsWon: s(0, 0), inPlay: true });

    const serveLog = logOf([setStart({ serving: 'B' }), point('A')]);
    expect(after(serveLog, removeEvents(serveLog, [at(serveLog, 1).id])).set?.serving).toBe('B');
  });

  it('cierra el set si al eliminar queda ganado', () => {
    const open = logOf([setStart({ score: s(24, 22) }), ...points('BBA')]);
    const events = removeEvents(open, [at(open, 1).id]);
    expect(types(events)).toEqual(['set_start', 'point', 'point', 'set_end']);
  });

  it('un final eliminado no reaparece', () => {
    const log = closed();
    expect(removeEvents(log, [at(log, 2).id])).toEqual(log.events.slice(0, 2));
  });

  it('sin coincidencias no cambia nada', () => {
    const log = closed();
    expect(removeEvents(log, ['x'])).toBe(log.events);
  });
});

describe('reordenar', () => {
  const log = logOf([setStart(), point('A', 1), point('B', 2), point('A', 3)]);

  it.each([
    [1, 3, [0, 2, 3, 1]],
    [3, 1, [0, 3, 1, 2]],
    [1, 99, [0, 2, 3, 1]],
  ])('mueve del %i al %i', (from, to, expected) => {
    expect(times(moveEvent(log, at(log, from).id, to))).toEqual(expected);
  });

  it('recalcula el saque', () => {
    expect(after(log, moveEvent(log, at(log, 2).id, 3)).set?.serving).toBe('B');
  });

  it('a su misma posición no cambia nada', () => {
    expect(moveEvent(log, at(log, 2).id, 2)).toBe(log.events);
  });
});

describe('ordenar por tiempo', () => {
  it('conserva el orden de los simultáneos y deja los sin tiempo tras el que seguían', () => {
    const [lead, a, pending, b, c] = [
      setStart({}, null),
      point('A', 30),
      point('B', null),
      point('A', 10),
      point('B', 10),
    ] as const;
    expect(sortByTime(logOf([lead, a, pending, b, c]))).toEqual([lead, b, c, a, pending]);
  });

  it('recalcula el marcador', () => {
    const log = logOf([point('A', 10), setStart({}, 0)]);
    expect(currentState(log).set?.score).toEqual(s(0, 0));
    expect(after(log, sortByTime(log)).set?.score).toEqual(s(1, 0));
  });

  it('si ya están en orden no cambia nada', () => {
    const { events } = logOf([setStart(), point('A', null), point('B', 5)]);
    expect(sortByTime(logOf(events))).toBe(events);
    expect(sortByTime(logOf([]))).toEqual([]);
  });
});

describe('desplazar', () => {
  const { events } = logOf([setStart({}, 1000), point('A', 2000), point('B', null), point('A', 3000)]);
  const id = (index: number) => events[index]?.id ?? '';

  it('desde uno en adelante', () => {
    const result = shiftEvents(events, idsFrom(events, id(1)), 1500);
    expect(result.ok && times(result.events)).toEqual([1000, 3500, null, 4500]);
  });

  it('solo los seleccionados, también hacia atrás y hasta cero', () => {
    const result = shiftEvents(events, [id(0), id(3)], -1000);
    expect(result.ok && times(result.events)).toEqual([0, 2000, null, 2000]);
  });

  it('si alguno quedara negativo no se aplica a ninguno', () => {
    expect(shiftEvents(events, idsFrom(events, id(0)), -1001)).toEqual({
      ok: false,
      error: expect.stringContaining('negativo') as string,
    });
  });

  it('sin nada que desplazar devuelve la misma lista', () => {
    for (const [ids, delta] of [[[id(2)], 5], [[], 5], [[id(1)], 0]] as const) {
      expect(shiftEvents(events, ids, delta)).toEqual({ ok: true, events });
    }
    expect(() => shiftEvents(events, [id(1)], 0.5)).toThrow('entero');
  });
});
