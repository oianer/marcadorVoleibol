import { describe, expect, it } from 'vitest';
import { createProject, defaultSetRules } from './create-project';

describe('createProject', () => {
  it('basta con el nombre', () => {
    const project = createProject({ name: '  Final  ' });
    expect(project.match).toMatchObject({ name: 'Final', date: '', competition: '', category: '' });
    expect(project.designs.map((design) => design.id)).toEqual([project.activeDesignId]);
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
