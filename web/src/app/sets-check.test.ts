import { describe, expect, it } from 'vitest';
import { defaultSetRules } from '../domain/create-project';
import type { InitialState, MatchRules } from '../domain/project';
import { checkSets, EMPTY_FIELDS, ruleKey, scoreKey } from './sets-check';

const rules: MatchRules = { bestOf: 5, sets: defaultSetRules(5) };
const NAN = Number.NaN;

const defaultInitialState = (): InitialState => ({
  setNumber: 1,
  previousSets: { kind: 'results', results: [] },
  score: { A: 0, B: 0 },
  serving: 'A',
  timeouts: { A: 0, B: 0 },
});

const startingAtSet3 = (results: InitialState['previousSets'] & { kind: 'results' }): InitialState => ({
  ...defaultInitialState(),
  setNumber: 3,
  previousSets: results,
});

describe('checkSets', () => {
  it('no avisa de nada con las reglas oficiales y el comienzo del partido', () => {
    const problems = checkSets({ rules, initialState: defaultInitialState() });
    expect(problems.rules).toEqual({ messages: [], fields: [] });
    expect(problems.start).toEqual({ messages: [], fields: [] });
  });

  it('un resultado vacío avisa en la opción del vídeo y marca solo los campos vacíos', () => {
    const initialState = startingAtSet3({
      kind: 'results',
      results: [
        { A: 25, B: 20 },
        { A: NAN, B: 18 },
      ],
    });
    const problems = checkSets({ rules, initialState });
    expect(problems.start).toEqual({ messages: [EMPTY_FIELDS], fields: [scoreKey('results.1', 'A')] });
    expect(problems.rules.messages).toEqual([]);
  });

  it('al completar el resultado desaparecen el aviso y las marcas', () => {
    const initialState = startingAtSet3({
      kind: 'results',
      results: [
        { A: 25, B: 20 },
        { A: 25, B: 18 },
      ],
    });
    expect(checkSets({ rules, initialState }).start).toEqual({ messages: [], fields: [] });
  });

  it('un campo de reglas vacío avisa en la opción de las reglas, no en la del vídeo', () => {
    const sets = rules.sets.map((set, index) => (index === 1 ? { ...set, minLead: NAN } : set));
    const problems = checkSets({ rules: { ...rules, sets }, initialState: defaultInitialState() });
    expect(problems.rules).toEqual({ messages: [EMPTY_FIELDS], fields: [ruleKey(1, 'minLead')] });
    expect(problems.start.messages).toEqual([]);
  });

  it('unas reglas imposibles marcan los campos de ese set y no comprueban el estado inicial', () => {
    const sets = rules.sets.map((set, index) => (index === 0 ? { ...set, targetPoints: 0 } : set));
    const problems = checkSets({ rules: { ...rules, sets }, initialState: defaultInitialState() });
    expect(problems.rules.messages[0]).toMatch(/^Set 1: /);
    expect(problems.rules.fields).toEqual([
      ruleKey(0, 'targetPoints'),
      ruleKey(0, 'minLead'),
      ruleKey(0, 'maxTimeouts'),
    ]);
    expect(problems.start.messages).toEqual([]);
  });

  it('un estado imposible avisa en la opción del vídeo', () => {
    const initialState: InitialState = { ...defaultInitialState(), setNumber: 3 };
    const { start } = checkSets({
      rules,
      initialState: { ...initialState, previousSets: { kind: 'won', won: { A: 0, B: 0 } } },
    });
    expect(start.messages.length).toBeGreaterThan(0);
    expect(start.fields).toEqual([]);
  });
});
