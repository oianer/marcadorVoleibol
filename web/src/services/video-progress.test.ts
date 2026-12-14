import { expect, it } from 'vitest';
import type { RunningVideo } from './desktop';
import { describeProgress, formatRemaining } from './video-progress';

const RUNNING: RunningVideo = {
  state: 'running',
  projectId: 'a',
  name: 'a.mp4',
  cancelling: false,
  phase: 'Generando el vídeo',
  fraction: 0.409,
  remainingSeconds: 200,
};

it.each<[Partial<RunningVideo>, string]>([
  [{}, 'Generando el vídeo: 40 % · quedan unos 3 min'],
  [{ remainingSeconds: null }, 'Generando el vídeo: 40 %'],
  [{ fraction: null, remainingSeconds: null }, 'Generando el vídeo…'],
  [{ phase: null }, 'Empezando…'],
  [{ cancelling: true }, 'Cancelando…'],
  // «Lento»: dos fases, cada una con su nombre y su avance.
  [{ phase: 'Analizando el vídeo', fraction: 0.95 }, 'Analizando el vídeo: 95 % · quedan unos 3 min'],
  [{ phase: 'Generando el vídeo', fraction: 0 }, 'Generando el vídeo: 0 % · quedan unos 3 min'],
])('describe el progreso: %o', (change, expected) => {
  expect(describeProgress({ ...RUNNING, ...change })).toBe(expected);
});

it.each([
  [5, 'queda menos de 1 min'],
  [60, 'queda 1 min'],
  [200, 'quedan unos 3 min'],
  [3900, 'queda 1 h 05 min'],
  [7500, 'quedan unas 2 h 05 min'],
])('lo que queda: %i s', (seconds, expected) => {
  expect(formatRemaining(seconds)).toBe(expected);
});
