// Lo que enseña la ventana de fin de partido (`resumen-y-estadisticas`, D3): el ganador primero y los
// parciales en ese mismo orden.
import type { PerTeam, Score, TeamId } from './project';

export interface MatchEnd {
  /** El ganador y, después, el otro equipo. */
  readonly order: readonly [TeamId, TeamId];
  /** Un parcial por set, `25-20`, con los puntos en el orden de los equipos. */
  readonly partials: readonly string[];
}

export function matchEndResult(
  setsWon: PerTeam<number>,
  sets: readonly { readonly score: Score }[],
): MatchEnd {
  const order = setsWon.B > setsWon.A ? (['B', 'A'] as const) : (['A', 'B'] as const);
  return { order, partials: sets.map(({ score }) => `${score[order[0]]}-${score[order[1]]}`) };
}
