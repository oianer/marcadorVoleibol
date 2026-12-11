// Estadísticas de un partido en directo a partir de su registro (`resumen-y-estadisticas`, D1):
// fecha, duraciones y cronología punto a punto. Función pura: el marcador sale de `replay`.
import { liveLog, type ScoredMatch } from './live-match';
import { replay, type MatchStep } from './match-state';
import type { Milliseconds, Score, TeamId, Timestamp } from './project';

/** Una columna de la cronología. */
export type StatsColumn =
  /** `score`: tanteo de quien gana el punto, contando este. */
  | { readonly kind: 'point'; readonly team: TeamId; readonly score: number }
  /** `number`: cuál es en el set para ese equipo (1.º, 2.º…). */
  | { readonly kind: 'timeout'; readonly team: TeamId; readonly number: number }
  | { readonly kind: 'correction'; readonly score: Score };

export interface SetStats {
  readonly number: number;
  /** Tanteo final o, a medias, el que lleva. */
  readonly score: Score;
  readonly winner: TeamId | null;
  /** Del primer punto a su cierre; `null` si no tiene puntos. */
  readonly durationMs: Milliseconds | null;
  readonly columns: readonly StatsColumn[];
}

export interface MatchStats {
  /** Hora del primer punto; `null` si no hay ninguno. */
  readonly startedAt: Timestamp | null;
  /** Del primer punto al cierre del último set, descansos incluidos. */
  readonly durationMs: Milliseconds | null;
  readonly sets: readonly SetStats[];
}

interface SetDraft {
  readonly number: number;
  score: Score;
  winner: TeamId | null;
  readonly columns: StatsColumn[];
  readonly timeouts: { A: number; B: number };
  firstPointAt: Timestamp | null;
  /** Hora del último punto, tiempo muerto o corrección. */
  lastAt: Timestamp | null;
  wonAt: Timestamp | null;
  closedAt: Timestamp | null;
}

export function matchStats(match: ScoredMatch): MatchStats {
  const drafts: SetDraft[] = [];
  for (const step of replay(liveLog(match))) collect(drafts, step);

  const timed = drafts.filter((set) => set.firstPointAt !== null);
  const startedAt = timed[0]?.firstPointAt ?? null;
  const last = timed.at(-1);
  return {
    startedAt,
    durationMs: startedAt && last ? elapsed(startedAt, endOf(last)) : null,
    sets: drafts.map((set) => ({
      number: set.number,
      score: set.score,
      winner: set.winner,
      durationMs: set.firstPointAt ? elapsed(set.firstPointAt, endOf(set)) : null,
      columns: set.columns,
    })),
  };
}

/** `25:26`, o `1:02:03` desde una hora. */
export function formatDuration(ms: Milliseconds): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const pad = (value: number) => String(value).padStart(2, '0');
  const rest = `${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
  return hours > 0 ? `${hours}:${rest}` : rest;
}

/** `11/12/2026`, en la hora local de quien mira. */
export function formatStartDate(at: Timestamp): string {
  const date = new Date(at);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** `11:01`, en la hora local de quien mira. */
export function formatStartTime(at: Timestamp): string {
  const date = new Date(at);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function collect(drafts: SetDraft[], { event, state, issues }: MatchStep): void {
  if (event.type === 'set_start') {
    if (issues.some(({ code }) => code === 'match_finished')) return;
    drafts.push({
      number: event.payload.setNumber,
      score: event.payload.score,
      winner: state.setWinner,
      columns: [],
      timeouts: { ...event.payload.timeouts },
      firstPointAt: null,
      lastAt: null,
      wonAt: null,
      closedAt: null,
    });
    return;
  }

  const set = drafts.at(-1);
  if (!set) return;
  // Un tiempo muerto de más, ya confirmado, no cuenta en el marcador pero se pidió. Un punto en un
  // set ya ganado sin cerrar viene de bajar la meta manteniendo lo anotado: también se jugó.
  const kept = issues.every(
    ({ code }) => code === 'no_timeouts_left' || (code === 'set_finished' && !state.closed),
  );
  if (!kept) return;

  const at = event.recordedAt;
  switch (event.type) {
    case 'point': {
      const { team } = event;
      const score = issues.length === 0 ? state.set!.score[team] : set.score[team] + 1;
      set.score = { ...set.score, [team]: score };
      set.columns.push({ kind: 'point', team, score });
      set.firstPointAt ??= at;
      set.lastAt = at;
      break;
    }
    case 'timeout':
      set.timeouts[event.team] += 1;
      set.columns.push({ kind: 'timeout', team: event.team, number: set.timeouts[event.team] });
      set.lastAt = at;
      break;
    case 'score_correction':
      set.score = state.set!.score;
      set.columns.push({ kind: 'correction', score: set.score });
      set.lastAt = at;
      break;
    case 'set_end':
      if (issues.length === 0) set.closedAt = at;
      break;
    case 'serve_change':
      return;
  }
  set.winner = state.setWinner;
  set.wonAt = state.setWinner ? (set.wonAt ?? at) : null;
}

/** El `set_end` o, si falta, lo que gana el set; a medias, lo último anotado. */
function endOf({ closedAt, wonAt, lastAt, firstPointAt }: SetDraft): Timestamp {
  return closedAt ?? wonAt ?? lastAt ?? firstPointAt!;
}

function elapsed(from: Timestamp, to: Timestamp): Milliseconds {
  return Math.max(0, Date.parse(to) - Date.parse(from));
}
