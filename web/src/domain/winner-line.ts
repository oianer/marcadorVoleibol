import type { MatchFormat, Score, TeamId } from './project';
import { matchWinner, setsRemaining } from './volleyball-rules';

/**
 * «Ganador: Ibaiondo · queda 1 set» (T4): con todos los sets, desde que un equipo tiene los necesarios y
 * hasta que se cierra el último. `null` si no hay ganador, si el partido ya ha terminado o si no se
 * juegan todos los sets.
 */
export function winnerLine(
  setsWon: Score,
  format: MatchFormat,
  teamName: (team: TeamId) => string,
): string | null {
  const winner = matchWinner(setsWon, format);
  const remaining = setsRemaining(setsWon, format);
  if (!winner || remaining === 0) return null;
  return `Ganador: ${teamName(winner)} · ${remaining === 1 ? 'queda 1 set' : `quedan ${remaining} sets`}`;
}
