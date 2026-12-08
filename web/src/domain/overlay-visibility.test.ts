import { describe, expect, it } from 'vitest';
import { createProject } from './create-project';
import { overlayStartMs } from './overlay-visibility';
import type { MatchEvent } from './project';

const project = createProject({ name: 'Final' });

function setStart(videoTimeMs: number | null, setNumber = 1): MatchEvent {
  return {
    id: `set-${setNumber}`,
    type: 'set_start',
    videoTimeMs,
    recordedAt: project.createdAt,
    payload: { setNumber, score: { A: 0, B: 0 }, serving: 'A', targetPoints: 25, minLead: 2 },
  };
}

describe('inicio del marcador', () => {
  it('por defecto aparece con el primer inicio de set', () => {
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
