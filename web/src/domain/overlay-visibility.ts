// Desde cuándo y hasta cuándo se ve el marcador en el vídeo.
import type { Milliseconds, Project } from './project';

/**
 * Cuándo aparece. `null` si depende del primer inicio de set y no hay ninguno o le falta el tiempo.
 */
export function overlayStartMs({
  overlay,
  events,
}: Pick<Project, 'overlay' | 'events'>): Milliseconds | null {
  if (overlay.start === 'video_start') return 0;
  return events.find((event) => event.type === 'set_start')?.videoTimeMs ?? null;
}
