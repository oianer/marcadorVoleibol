import { describe, expect, it } from 'vitest';
import { parseHash, projectHash, SECTIONS, timeProblemsHash } from './routes';

describe('enrutado por hash', () => {
  it('recupera el proyecto y la sección de cada dirección', () => {
    for (const { id } of SECTIONS) {
      expect(parseHash(projectHash('abc', id))).toEqual({
        kind: 'project',
        projectId: 'abc',
        section: id,
        timeProblems: false,
      });
    }
  });

  it.each(['', '#', '#/', '#/otra-cosa', '#/proyecto/'])('lleva al inicio con "%s"', (hash) => {
    expect(parseHash(hash)).toEqual({ kind: 'home' });
  });

  it.each(['#/proyecto/abc', '#/proyecto/abc/', '#/proyecto/abc/no-existe'])(
    'abre el partido con "%s"',
    (hash) => {
      expect(parseHash(hash)).toEqual({
        kind: 'project',
        projectId: 'abc',
        section: 'match',
        timeProblems: false,
      });
    },
  );

  it('la cronología puede pedir solo los eventos con problemas de tiempo', () => {
    expect(parseHash(timeProblemsHash('abc'))).toEqual({
      kind: 'project',
      projectId: 'abc',
      section: 'timeline',
      timeProblems: true,
    });
  });

  it('ignora una consulta que no reconoce', () => {
    expect(parseHash('#/proyecto/abc/cronologia?otra')).toMatchObject({
      section: 'timeline',
      timeProblems: false,
    });
  });
});
