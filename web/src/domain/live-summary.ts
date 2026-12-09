// Resumen público de un partido en directo (L5): lo que ve quien lo sigue. Lo calcula quien anota y
// se envía con el registro. Solo lleva datos que `live-sharing` permite publicar.
import type { CloudMatch } from './live-cloud';
import { viewLiveMatch, type LivePhase, type LiveTeam } from './live-match';
import type { BestOf, PerTeam, Score, TeamId, Timestamp } from './project';
import type { SetResult } from './volleyball-rules';

export interface LiveSummary {
  readonly teams: PerTeam<LiveTeam>;
  readonly bestOf: BestOf;
  readonly phase: LivePhase;
  /** Set en juego o, si no hay, el último. */
  readonly setNumber: number;
  /** Del set en juego o del último. */
  readonly score: Score;
  readonly setsWon: Score;
  /** Sets terminados, en orden. */
  readonly sets: readonly SetResult[];
  /** Pedidos en el set, sin contar los que superan el límite. */
  readonly timeouts: Score;
  readonly serving: TeamId;
  readonly winner: TeamId | null;
  /** Hora de la última modificación. */
  readonly updatedAt: Timestamp;
}

export function summarizeLiveMatch(match: CloudMatch): LiveSummary {
  const { phase, state, results } = viewLiveMatch(match);
  // Siempre hay set: el registro nace con el inicio del set 1.
  const set = state.set!;
  const team = ({ name, color }: LiveTeam): LiveTeam => ({ name, color });
  return {
    teams: { A: team(match.teams.A), B: team(match.teams.B) },
    bestOf: match.bestOf,
    phase,
    setNumber: set.setNumber,
    score: set.score,
    setsWon: state.setsWon,
    sets: results.map(({ score, winner }) => ({ score, winner })),
    timeouts: set.timeouts,
    serving: set.serving,
    winner: state.matchWinner,
    updatedAt: match.updatedAt,
  };
}
