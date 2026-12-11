import type { LiveTeam } from '../domain/live-match';
import { matchEndResult } from '../domain/match-end';
import type { PerTeam, Score } from '../domain/project';
import { readableTextColor } from '../domain/readable-color';
import { element } from './element';
import { barChartIcon, shareUpIcon } from './icons';

/**
 * Ventana de fin de partido, al anotar y al seguir: el título, el resultado en grande, los parciales
 * y, debajo, «Estadísticas» y «Compartir».
 */
export function matchEnd(
  teams: PerTeam<LiveTeam>,
  sets: readonly { readonly score: Score }[],
  setsWon: PerTeam<number>,
  statsHref: string,
): HTMLElement {
  const { order, partials } = matchEndResult(setsWon, sets);
  const boxes = order.map((team) => {
    const { name, color } = teams[team];
    const box = element(
      'p',
      { className: 'match-end__team' },
      element('span', { className: 'match-end__name' }, name),
      element('strong', { className: 'match-end__won numeric' }, String(setsWon[team])),
    );
    box.style.background = color;
    box.style.color = readableTextColor(color);
    return box;
  });
  // Cada parcial va entero: la línea solo se parte por las barras.
  const line = element('p', { className: 'match-end__partials numeric' });
  partials.forEach((partial, index) => {
    if (index > 0) line.append(' / ');
    line.append(element('span', {}, partial));
  });
  const card = element(
    'div',
    { className: 'match-end__card' },
    element('div', { className: 'match-end__teams' }, ...boxes),
    line,
  );
  const stats = element('a', { className: 'button button--tinted', href: statsHref }, barChartIcon(), 'Estadísticas');
  // «Compartir» se conecta con su menú en el grupo 4; hasta entonces, apagado.
  const share = element('button', { type: 'button', className: 'button button--tinted', disabled: true }, shareUpIcon(), 'Compartir');
  return element(
    'section',
    { className: 'match-end', ariaLabel: 'Resultado final' },
    element('h1', { className: 'match-end__title' }, 'Partido terminado'),
    card,
    element(
      'div',
      { className: 'match-end__actions' },
      stats,
      share,
    ),
  );
}
