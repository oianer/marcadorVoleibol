import { describe, expect, it } from 'vitest';
import { createProject, defaultSetRules, withBestOf } from './create-project';

describe('createProject', () => {
  it('basta con el nombre', () => {
    const project = createProject({ name: '  Final  ' });
    expect(project.match).toMatchObject({ name: 'Final', date: '', competition: '', category: '' });
    expect(project.designs.map((design) => design.id)).toEqual([project.activeDesignId]);
  });

  it('el marcador aparece al comenzar el vídeo', () => {
    expect(createProject({ name: 'Final' }).overlay).toEqual({ start: 'video_start', endMs: null });
  });

  it('rechaza un nombre vacío', () => {
    expect(() => createProject({ name: '   ' })).toThrow('obligatorio');
  });
});

describe('defaultSetRules', () => {
  it.each([3, 5] as const)('al mejor de %i, solo el último set es a 15', (bestOf) => {
    const targets = defaultSetRules(bestOf).map((rules) => rules.targetPoints);
    expect(targets).toHaveLength(bestOf);
    expect(targets.pop()).toBe(15);
    expect(new Set(targets)).toEqual(new Set([25]));
  });
});

describe('withBestOf', () => {
  const custom = (targetPoints: number) => ({ targetPoints, minLead: 1, maxTimeouts: 2 });

  it('al acortar, las reglas del decisivo pasan al nuevo decisivo', () => {
    const rules = { bestOf: 5 as const, sets: [21, 22, 23, 24, 11].map(custom) };
    expect(withBestOf(rules, 3)).toEqual({ bestOf: 3, sets: [21, 22, 11].map(custom) });
  });

  it('al alargar, los sets nuevos van a 25 y se conservan los ya puestos', () => {
    const rules = { bestOf: 3 as const, sets: [21, 22, 11].map(custom) };
    expect(withBestOf(rules, 5).sets).toEqual([
      custom(21),
      custom(22),
      { targetPoints: 25, minLead: 2, maxTimeouts: 2 },
      { targetPoints: 25, minLead: 2, maxTimeouts: 2 },
      custom(11),
    ]);
  });

  it('con el mismo formato no cambia nada', () => {
    const rules = { bestOf: 5 as const, sets: defaultSetRules(5) };
    expect(withBestOf(rules, 5)).toBe(rules);
  });
});
