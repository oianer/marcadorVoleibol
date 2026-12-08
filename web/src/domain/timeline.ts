// Línea temporal del marcador: qué se ve desde cada milisegundo (D1, D4). Función pura.
import { checkEvents, type EventIssue } from './event-issues';
import { initialMatchState, replay, type MatchStep } from './match-state';
import { overlayStartMs } from './overlay-visibility';
import type { Milliseconds, Project, TeamId } from './project';
import { scoreboardState, type ScoreboardState } from './scoreboard-svg';

export type TimelineSource = Pick<
  Project,
  'rules' | 'initialState' | 'events' | 'overlay' | 'match'
>;

/** Lo que dura el letrero de un tiempo muerto si el juego no se reanuda antes. */
export const TIMEOUT_NOTICE_MS: Milliseconds = 30_000;

export interface ScoreboardChange {
  readonly fromMs: Milliseconds;
  readonly state: ScoreboardState;
}

/** Por qué no se puede generar el vídeo; vacío si se puede. */
export function timelineProblems(project: TimelineSource): string[] {
  if (project.events.length === 0) return ['No hay ningún evento registrado.'];

  const issues = checkEvents(project).flatMap((step) => step.issues);
  const problems: string[] = [];
  const add = (code: EventIssue['code'], one: string, many: string) => {
    const count = issues.filter((issue) => issue.code === code).length;
    if (count > 0) problems.push(count === 1 ? `1 evento ${one}.` : `${count} eventos ${many}.`);
  };
  add('time_missing', 'no tiene tiempo', 'no tienen tiempo');
  add('time_negative', 'tiene un tiempo negativo', 'tienen un tiempo negativo');
  add(
    'time_out_of_order',
    'tiene un tiempo anterior al del evento que le precede',
    'tienen un tiempo anterior al del evento que les precede',
  );

  const start = overlayStartMs(project);
  const { endMs } = project.overlay;
  // Si hay un inicio de set sin tiempo, ya se ha dicho.
  if (start === null && !project.events.some(({ type }) => type === 'set_start')) {
    problems.push('El marcador aparece con el primer inicio de set, pero no hay ninguno.');
  }
  if (start !== null && endMs !== null && endMs <= start) {
    problems.push('El marcador no llega a verse: desaparece antes de aparecer.');
  }
  return problems;
}

/**
 * Los cambios del marcador, en orden de tiempo, mientras es visible. De los simultáneos queda el
 * último de la lista. El final del letrero de un tiempo muerto es un cambio sin evento (E2). Solo
 * tiene sentido si no hay `timelineProblems`.
 */
export function scoreboardChanges(
  project: TimelineSource,
  start = overlayStartMs(project),
): ScoreboardChange[] {
  if (start === null) return [];
  const { endMs } = project.overlay;

  const changes: ScoreboardChange[] = [];
  let current = initialMatchState(project);
  let notice: { readonly team: TeamId; readonly endMs: Milliseconds } | null = null;

  const add = (timeMs: Milliseconds) => {
    // Lo anterior a que aparezca se ve al aparecer.
    const fromMs = Math.max(start, timeMs);
    if (changes.at(-1)?.fromMs === fromMs) changes.pop();
    changes.push({ fromMs, state: scoreboardState(project, current, notice?.team) });
  };
  /** Quita el letrero si en ese momento ya ha terminado. */
  const expireNotice = (timeMs: Milliseconds) => {
    if (!notice || notice.endMs > timeMs) return;
    const { endMs: noticeEndMs } = notice;
    notice = null;
    add(noticeEndMs);
  };

  add(start);
  for (const step of replay(project)) {
    const { event, state } = step;
    if (event.videoTimeMs === null) continue;
    expireNotice(event.videoTimeMs);
    current = state;
    if (event.type === 'timeout' && step.issues.length === 0) {
      notice = { team: event.team, endMs: event.videoTimeMs + TIMEOUT_NOTICE_MS };
    } else if (resumesPlay(step)) {
      notice = null;
    }
    add(event.videoTimeMs);
  }
  expireNotice(Infinity);
  return changes.filter(({ fromMs }) => endMs === null || fromMs < endMs);
}

/**
 * Qué se ve en cada instante, para comprobarlo antes de generar (G7); `null`, nada. Con todos los
 * tiempos es lo mismo que en el vídeo. Un evento sin tiempo se nota a partir del siguiente que lo
 * tiene, y si le falta al inicio de set con el que aparece el marcador, se ve desde el principio.
 */
export function scoreboardPreview(
  project: TimelineSource,
): (timeMs: Milliseconds) => ScoreboardState | null {
  const changes = scoreboardChanges(project, overlayStartMs(project) ?? 0).reverse();
  const { endMs } = project.overlay;
  return (timeMs) => {
    if (endMs !== null && timeMs >= endMs) return null;
    return changes.find(({ fromMs }) => fromMs <= timeMs)?.state ?? null;
  };
}

/** Pone fin a un tiempo muerto. Un inicio de set cuenta aunque sea incoherente: empieza igual. */
function resumesPlay({ event, issues }: MatchStep): boolean {
  if (event.type === 'set_start') return true;
  return (event.type === 'point' || event.type === 'set_end') && issues.length === 0;
}
