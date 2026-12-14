import { describe, expect, it } from 'vitest';
import { defaultSetRules } from './create-project';
import { createProject } from './create-project';
import { overlayStartMs } from './overlay-visibility';
import type { MatchEvent } from './project';

const created = createProject({ name: 'Final' });
/** Con el primer inicio de set, como los proyectos anteriores a que el nuevo empezara con el vídeo. */
const project = { ...created, overlay: { start: 'first_set_start', endMs: null } } as typeof created;

function setStart(videoTimeMs: number | null, setNumber = 1): MatchEvent {
  return {
    id: `set-${setNumber}`,
    type: 'set_start',
    videoTimeMs,
    recordedAt: project.createdAt,
    payload: {
      ...defaultSetRules(5)[0]!,
      setNumber,
      score: { A: 0, B: 0 },
      serving: 'A',
      timeouts: { A: 0, B: 0 },
    },
  };
}

describe('inicio del marcador', () => {
  it('con el primer inicio de set, aparece con el primero', () => {
    const events = [setStart(130_000), setStart(900_000, 2)];

    expect(overlayStartMs({ ...project, events })).toBe(130_000);
  });

  it('puede aparecer al comenzar el vídeo', () => {
    const overlay = { start: 'video_start', endMs: null } as const;

    expect(overlayStartMs({ overlay, events: [setStart(130_000)] })).toBe(0);
  });

  it('no se sabe sin inicio de set o sin su tiempo', () => {
    expect(overlayStartMs(project)).toBeNull();
    expect(overlayStartMs({ ...project, events: [setStart(null)] })).toBeNull();
  });
});
