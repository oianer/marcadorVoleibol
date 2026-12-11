import type { PerTeam } from '../domain/project';
import type { SetResult } from '../domain/volleyball-rules';
import { element } from './element';

/**
 * Una fila por set terminado, con sus puntos y quién lo ganó. La usan seguir y el resumen de anotar;
 * las clases `set-winner` y `set-loser` solo se destacan donde su hoja de estilos lo pida.
 */
export function setResults(
  sets: readonly Pick<SetResult, 'score' | 'winner'>[],
  teams: PerTeam<{ readonly name: string }>,
): HTMLUListElement {
  const rows = sets.map(({ score, winner }, index) => {
    const points = (team: 'A' | 'B') =>
      element('span', { className: team === winner ? 'set-winner' : 'set-loser' }, String(score[team]));
    return element(
      'li',
      {},
      `Set ${index + 1}: `,
      points('A'),
      ' – ',
      points('B'),
      element('span', { className: 'muted' }, ` · ${teams[winner].name}`),
    );
  });
  return element('ul', { className: 'set-results numeric' }, ...rows);
}
