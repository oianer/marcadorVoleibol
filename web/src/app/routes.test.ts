import { describe, expect, it } from 'vitest';
import { parseHash, projectHash, SECTIONS } from './routes';

describe('enrutado por hash', () => {
  it('recupera el proyecto y la sección de cada dirección', () => {
    for (const { id } of SECTIONS) {
      expect(parseHash(projectHash('abc', id))).toEqual({
        kind: 'project',
        projectId: 'abc',
        section: id,
      });
    }
  });

  it.each(['', '#', '#/', '#/otra-cosa', '#/proyecto/'])('lleva al inicio con "%s"', (hash) => {
    expect(parseHash(hash)).toEqual({ kind: 'home' });
  });

  it.each(['#/proyecto/abc', '#/proyecto/abc/', '#/proyecto/abc/no-existe'])(
    'abre el partido con "%s"',
    (hash) => {
      expect(parseHash(hash)).toEqual({ kind: 'project', projectId: 'abc', section: 'match' });
    },
  );
});
