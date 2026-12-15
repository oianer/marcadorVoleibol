import type { VideoJob } from './desktop';

/** Lo que hace falta de un trabajo para decir cómo va. */
export type Progress = Pick<VideoJob, 'cancelling' | 'phase' | 'fraction' | 'remainingSeconds'>;

/** `Generando el vídeo: 40 % · quedan unos 12 min`. */
export function describeProgress(status: Progress): string {
  const { cancelling, phase, fraction, remainingSeconds } = status;
  if (cancelling) return 'Cancelando…';
  if (phase === null) return 'Empezando…';
  const percent = fraction === null ? '…' : `: ${Math.floor(fraction * 100)} %`;
  const remaining = remainingSeconds === null ? '' : ` · ${formatRemaining(remainingSeconds)}`;
  return `${phase}${percent}${remaining}`;
}

export function formatRemaining(seconds: number): string {
  if (seconds < 60) return 'queda menos de 1 min';
  const total = Math.round(seconds / 60);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours > 0) {
    const padded = String(minutes).padStart(2, '0');
    return hours > 1 ? `quedan unas ${hours} h ${padded} min` : `queda 1 h ${padded} min`;
  }
  return minutes > 1 ? `quedan unos ${minutes} min` : 'queda 1 min';
}
