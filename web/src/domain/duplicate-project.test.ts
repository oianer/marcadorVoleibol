import { describe, expect, it } from 'vitest';
import { createProject } from './create-project';
import { duplicateProject } from './duplicate-project';

describe('duplicar proyecto', () => {
  it('crea una copia con otro identificador, fecha y nombre', () => {
    const original = createProject({ name: 'Final' }, new Date('2026-01-01'));
    const copy = duplicateProject(original, new Date('2026-02-01'));

    expect(copy.id).not.toBe(original.id);
    expect(copy.match.name).toBe('Final (copia)');
    expect(copy.updatedAt).toBe('2026-02-01T00:00:00.000Z');
    expect(copy.teams).toEqual(original.teams);
    expect(original.match.name).toBe('Final');
  });
});
