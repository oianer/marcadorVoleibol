import { describe, expect, it } from 'vitest';
import {
  DISPUTED_HASH,
  followHash,
  liveHash,
  LIVE_NEW_HASH,
  parseHash,
  projectHash,
  SECTIONS,
  timeProblemsHash,
} from './routes';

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

  it('los partidos disputados tienen su dirección', () => {
    expect(DISPUTED_HASH).toBe('#/disputado');
    expect(parseHash(DISPUTED_HASH)).toEqual({ kind: 'disputed' });
    expect(parseHash('#/disputado/')).toEqual({ kind: 'disputed' });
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

describe('rutas del marcador en directo', () => {
  it('anotar: sin id es el formulario y con id es la pantalla de anotar', () => {
    expect(parseHash(LIVE_NEW_HASH)).toEqual({ kind: 'live-new' });
    expect(parseHash('#/anotar/')).toEqual({ kind: 'live-new' });
    expect(parseHash(liveHash('abc-123'))).toEqual({ kind: 'live', matchId: 'abc-123', editKey: null });
  });

  it('el enlace de edición lleva el secreto tras ?k=', () => {
    const key = 'AbCdEfGhIjKlMnOpQrSt_-';
    expect(liveHash('abc-123', key)).toBe(`#/anotar/abc-123?k=${key}`);
    expect(parseHash(liveHash('abc-123', key))).toEqual({ kind: 'live', matchId: 'abc-123', editKey: key });
  });

  it('un secreto sin la forma de L4 se ignora', () => {
    expect(parseHash('#/anotar/abc-123?k=secreto')).toEqual({ kind: 'live', matchId: 'abc-123', editKey: null });
  });

  it('seguir: lleva el código', () => {
    expect(parseHash(followHash('K7M2QX'))).toEqual({ kind: 'follow', code: 'K7M2QX' });
    expect(parseHash('#/ver/')).toEqual({ kind: 'home' });
  });
});
