// Línea temporal del marcador: qué se ve desde cada milisegundo (D1, D4). Función pura.
import { checkEvents, type EventIssue } from './event-issues';
import { initialMatchState, replay, type MatchState } from './match-state';
import { overlayStartMs } from './overlay-visibility';
import type { Milliseconds, Project } from './project';
import { scoreboardState, type ScoreboardState } from './scoreboard-svg';

export type TimelineSource = Pick<
  Project,
  'rules' | 'initialState' | 'events' | 'overlay' | 'match'
>;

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
 * último de la lista. Solo tiene sentido si no hay `timelineProblems`.
 */
export function scoreboardChanges(project: TimelineSource): ScoreboardChange[] {
  const start = overlayStartMs(project);
  if (start === null) return [];
  const { endMs } = project.overlay;
  const show = (state: MatchState) => scoreboardState(project, state);

  const changes: ScoreboardChange[] = [{ fromMs: start, state: show(initialMatchState(project)) }];
  for (const { event, state } of replay(project)) {
    if (event.videoTimeMs === null) continue;
    // Lo anterior a que aparezca se ve al aparecer.
    const fromMs = Math.max(start, event.videoTimeMs);
    if (changes.at(-1)!.fromMs === fromMs) changes.pop();
    changes.push({ fromMs, state: show(state) });
  }
  return changes.filter(({ fromMs }) => endMs === null || fromMs < endMs);
}
