import { describe, expect, it } from 'vitest';
import { searchEvents, type EventFilter } from './event-search';
import { logOf, point, serve, setStart, s } from './match-log.testing';
import { replay } from './match-state';

const events = [
  setStart({ score: s(17, 20) }, 0),
  point('A', 18_500),
  point('B', 19_000),
  serve('A'),
  point('A', null),
];
const steps = replay(logOf(events));

const find = (filter: Partial<EventFilter>) => {
  const search = searchEvents({ type: null, team: null, setNumber: null, text: '', ...filter });
  return steps.flatMap((step, index) => (search.matches(step) ? [index] : []));
};

describe('searchEvents', () => {
  it('sin criterios muestra todos', () => {
    expect(find({})).toEqual([0, 1, 2, 3, 4]);
  });

  it('busca por el marcador resultante', () => {
    expect(find({ text: '18-20' })).toEqual([1]);
    expect(find({ text: '18 - 21' })).toEqual([2, 3]);
  });

  it('busca por tipo, equipo y set', () => {
    expect(find({ type: 'point' })).toEqual([1, 2, 4]);
    expect(find({ team: 'A' })).toEqual([1, 3, 4]);
    expect(find({ type: 'point', team: 'A' })).toEqual([1, 4]);
    expect(find({ setNumber: 1 })).toHaveLength(5);
    expect(find({ setNumber: 2 })).toEqual([]);
  });

  it('sin milisegundos busca en todo el segundo', () => {
    expect(find({ text: '00:18' })).toEqual([1]);
    expect(find({ text: '19' })).toEqual([2]);
  });

  it('con milisegundos busca el instante exacto', () => {
    expect(find({ text: '00:18.500' })).toEqual([1]);
    expect(find({ text: '00:18.400' })).toEqual([]);
  });

  it('avisa si no entiende el texto y no filtra por él', () => {
    const search = searchEvents({ type: null, team: null, setNumber: null, text: 'abc' });
    expect(search.error).not.toBe('');
    expect(steps.every(search.matches)).toBe(true);
  });
});
