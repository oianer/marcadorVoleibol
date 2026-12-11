import { element } from '../components/element';
import { errorMessage, listGroup, row, segmented, segmentedRow } from '../components/field';
import {
  createLiveMatch,
  validateNewLiveMatch,
  type NewLiveMatch,
} from '../domain/live-match';
import type { BestOf, TeamId } from '../domain/project';
import type { LiveMatchRepository } from '../storage/live-match-repository';
import { createLiveMatchList } from './live-match-list';
import { HOME_HASH, liveHash } from './routes';

const DEFAULT_COLORS = { A: '#1d4ed8', B: '#b91c1c' } as const;

/** Datos mínimos para empezar a anotar: nombres, colores, 3 o 5 sets y quién saca (L1). */
export function createLiveStartView(live: LiveMatchRepository, signal: AbortSignal): HTMLElement {
  const teamControls = (team: TeamId, label: string) => {
    const name = element('input', { name: `name-${team}`, autocomplete: 'off' });
    const color = element('input', { name: `color-${team}`, type: 'color', value: DEFAULT_COLORS[team] });
    const error = errorMessage(`name-${team}-error`, name);
    name.addEventListener('input', () => error(''));
    const fields = [row(`Nombre del equipo ${label}`, name), error.node, row(`Color del ${label}`, color)];
    return { name, color, error, fields };
  };

  const local = teamControls('A', 'local');
  const visitor = teamControls('B', 'visitante');

  const bestOf = segmented(
    'Se juega',
    'best-of',
    [
      ['5', 'Al mejor de 5 sets'],
      ['3', 'Al mejor de 3 sets'],
    ],
    '5',
  );
  const firstServe = segmented<TeamId>(
    'Saca primero',
    'serve',
    [
      ['A', 'El local'],
      ['B', 'El visitante'],
    ],
    'A',
  );

  const submit = element('button', { className: 'button button--filled' }, 'Empezar a anotar');
  const problem = element('p', { className: 'error', role: 'alert' });

  const form = element(
    'form',
    { className: 'form', noValidate: true },
    listGroup('Equipos', ...local.fields, ...visitor.fields),
    listGroup('Partido', segmentedRow('Se juega', bestOf), segmentedRow('Saca primero', firstServe)),
    problem,
    submit,
  );

  const read = (): NewLiveMatch => ({
    teams: {
      A: { name: local.name.value, color: local.color.value },
      B: { name: visitor.name.value, color: visitor.color.value },
    },
    bestOf: Number(bestOf.value) as BestOf,
    firstServe: firstServe.value,
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    problem.textContent = '';
    const input = read();
    const errors = validateNewLiveMatch(input);
    if (errors.length > 0) {
      // Los mensajes salen en orden (local, visitante); cada uno va junto a su campo.
      const missingLocal = !input.teams.A.name.trim();
      local.error(missingLocal ? errors[0]! : '');
      visitor.error(input.teams.B.name.trim() ? '' : errors[missingLocal ? 1 : 0]!);
      (missingLocal ? local : visitor).name.focus();
      return;
    }
    submit.disabled = true;
    const match = createLiveMatch(input);
    live.save(match).then(
      () => {
        location.hash = liveHash(match.id);
      },
      (error) => {
        console.error('No se ha podido guardar el partido en el móvil', error);
        problem.textContent =
          'No se ha podido guardar el partido en este dispositivo. Revisa que el navegador permita guardar datos.';
        submit.disabled = false;
      },
    );
  });

  return element(
    'div',
    { className: 'live-start' },
    element('h2', {}, 'Anotar un partido en directo'),
    form,
    createLiveMatchList(live, signal),
    element('a', { className: 'button button--plain', href: HOME_HASH }, '‹ Volver'),
  );
}
