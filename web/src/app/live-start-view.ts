import { element } from '../components/element';
import { choice, errorMessage, field, group, radio } from '../components/field';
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
    return { name, color, error, fields: [field(`Nombre del equipo ${label}`, name), error.node, field(`Color del ${label}`, color)] };
  };

  const local = teamControls('A', 'local');
  const visitor = teamControls('B', 'visitante');

  const bestOfInputs = ([5, 3] as const).map((value) => ({
    value,
    input: radio('best-of', value === 5),
  }));
  const serveInputs = (['A', 'B'] as const).map((team) => ({ team, input: radio('serve', team === 'A') }));

  const submit = element('button', { className: 'primary' }, 'Empezar a anotar');
  const problem = element('p', { className: 'error', role: 'alert' });

  const form = element(
    'form',
    { className: 'card form', noValidate: true },
    ...local.fields,
    ...visitor.fields,
    group(
      'Se juega',
      ...bestOfInputs.map(({ value, input }) => choice(input, `Al mejor de ${value} sets`)),
    ),
    group(
      'Saca primero',
      ...serveInputs.map(({ team, input }) =>
        choice(input, team === 'A' ? 'El local' : 'El visitante'),
      ),
    ),
    problem,
    submit,
  );

  const read = (): NewLiveMatch => ({
    teams: {
      A: { name: local.name.value, color: local.color.value },
      B: { name: visitor.name.value, color: visitor.color.value },
    },
    bestOf: bestOfInputs.find(({ input }) => input.checked)!.value as BestOf,
    firstServe: serveInputs.find(({ input }) => input.checked)!.team,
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
    element('a', { className: 'button', href: HOME_HASH }, 'Volver'),
  );
}
