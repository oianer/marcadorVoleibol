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

/**
 * La pregunta al ganar un set: «Ibaiondo gana el set 25-20.»; con todos los sets, si ese set le da el
 * partido: «Ibaiondo gana el set 25-20 y el partido.» (T4). `setsWonBefore`, los sets de antes de él.
 */
export function setWonText(
  winner: TeamId,
  score: Score,
  setsWonBefore: Score,
  format: MatchFormat,
  teamName: (team: TeamId) => string,
): string {
  const other = winner === 'A' ? 'B' : 'A';
  const sets = { ...setsWonBefore, [winner]: setsWonBefore[winner] + 1 };
  const decides = format.playAllSets === true && matchWinner(setsWonBefore, format) === null && matchWinner(sets, format) === winner;
  return `${teamName(winner)} gana el set ${score[winner]}-${score[other]}${decides ? ' y el partido' : ''}.`;
}
