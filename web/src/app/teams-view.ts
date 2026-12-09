import { element } from '../components/element';
import { errorMessage, field, group, numberInput } from '../components/field';
import { MAX_PLAYER_NUMBER, MAX_PLAYERS, playerProblems } from '../domain/presentation';
import type { Player, Team, TeamColors, TeamId } from '../domain/project';
import { loadLogo } from '../services/logo-loader';
import type { ProjectStore } from '../services/project-store';

const COLORS = [
  { key: 'primary', label: 'Principal' },
  { key: 'secondary', label: 'Secundario' },
  { key: 'text', label: 'Texto' },
] as const;

/** Nombres, colores y escudo de los dos equipos. Cada cambio válido se guarda al momento. */
export function createTeamsView(store: ProjectStore, signal: AbortSignal): HTMLElement {
  return element(
    'div',
    { className: 'team-forms' },
    teamForm(store, 'A', signal),
    teamForm(store, 'B', signal),
  );
}

function teamForm(store: ProjectStore, id: TeamId, signal: AbortSignal): HTMLElement {
  const team = store.state.project!.teams[id];
  const save = (change: (team: Team) => Partial<Team>) =>
    store.update((project) => {
      const current = project.teams[id];
      return {
        ...project,
        teams: { ...project.teams, [id]: { ...current, ...change(current) } },
      };
    });

  const requiredText = (key: 'name' | 'abbreviation', error: string) => {
    const input = element('input', { value: team[key], autocomplete: 'off' });
    const message = errorMessage(`team-${id}-${key}-error`, input);
    input.addEventListener('input', () => {
      const value = input.value.trim();
      message(value ? '' : error);
      if (value) save(() => ({ [key]: value }));
    });
    return { input, message };
  };

  const name = requiredText('name', 'El nombre es obligatorio; se conserva el anterior.');
  const abbreviation = requiredText(
    'abbreviation',
    'La abreviatura es obligatoria; se conserva la anterior.',
  );

  const shortName = element('input', { value: team.shortName, autocomplete: 'off' });
  shortName.addEventListener('input', () => save(() => ({ shortName: shortName.value.trim() })));

  const color = ({ key, label }: { key: keyof TeamColors; label: string }) => {
    const input = element('input', { type: 'color', value: team.colors[key] });
    input.addEventListener('input', () =>
      save(({ colors }) => ({ colors: { ...colors, [key]: input.value } })),
    );
    return field(label, input);
  };

  return element(
    'form',
    { className: 'card form', noValidate: true, onsubmit: (event) => event.preventDefault() },
    element('h3', {}, `Equipo ${id}`),
    field('Nombre', name.input),
    name.message.node,
    field('Abreviatura', abbreviation.input),
    abbreviation.message.node,
    field('Nombre corto para el marcador (opcional)', shortName),
    group('Colores', ...COLORS.map(color)),
    logoControls(store, id, signal, (logo) => save(() => ({ logo }))),
    playerControls(id, team.players, (players) => save(() => ({ players }))),
  );
}

interface PlayerRow {
  /** Texto escrito; vacío o inválido hasta que se complete. */
  number: string;
  name: string;
  libero: boolean;
}

/**
 * Jugadoras de la alineación. Se edita una copia y solo se guarda cuando la lista es válida:
 * mientras no lo sea se explica por qué y se conserva lo último guardado.
 */
function playerControls(
  id: TeamId,
  saved: readonly Player[],
  save: (players: Player[]) => void,
): HTMLElement {
  let rows: PlayerRow[] = saved.map(({ number, name, libero }) => ({
    number: String(number),
    name,
    libero,
  }));
  const list = element('ul', { className: 'players' });
  const errors = element('ul', { className: 'error', role: 'alert' });
  const add = element('button', { type: 'button' }, 'Añadir jugadora');
  const count = element('p', { className: 'muted' });

  const parsed = (): Player[] =>
    rows.map(({ number, name, libero }) => ({
      number: number.trim() === '' ? NaN : Number(number),
      name: name.trim(),
      libero,
    }));

  /** Dice si la lista vale y, si no, por qué. */
  const check = (): Player[] | null => {
    const players = parsed();
    const problems = playerProblems(players);
    errors.replaceChildren(
      ...(problems.length > 0 ? [...problems, 'Se conserva la última lista válida.'] : []).map(
        (text) => element('li', {}, text),
      ),
    );
    add.disabled = rows.length >= MAX_PLAYERS;
    count.textContent = `${rows.length} de ${MAX_PLAYERS} jugadoras.`;
    return problems.length === 0 ? players : null;
  };

  /** Guarda si la lista vale. */
  const commit = () => {
    const players = check();
    if (players) save(players);
  };

  const render = () => {
    list.replaceChildren(
      ...rows.map((row, index) => {
        const number = numberInput(undefined, 0, MAX_PLAYER_NUMBER);
        number.value = row.number;
        number.ariaLabel = `Dorsal de la jugadora ${index + 1}`;
        number.addEventListener('input', () => {
          row.number = number.value;
          commit();
        });
        const name = element('input', {
          value: row.name,
          autocomplete: 'off',
          ariaLabel: `Nombre de la jugadora ${index + 1}`,
          placeholder: 'Nombre',
        });
        name.addEventListener('input', () => {
          row.name = name.value;
          commit();
        });
        const libero = element('input', { type: 'checkbox', checked: row.libero });
        libero.addEventListener('change', () => {
          row.libero = libero.checked;
          commit();
        });
        const move = (label: string, offset: number) => {
          const target = index + offset;
          const button = element(
            'button',
            { type: 'button', ariaLabel: `${label} a la jugadora ${index + 1}` },
            offset < 0 ? '↑' : '↓',
          );
          button.disabled = target < 0 || target >= rows.length;
          button.addEventListener('click', () => {
            [rows[index], rows[target]] = [rows[target]!, rows[index]!];
            render();
            commit();
          });
          return button;
        };
        const remove = element(
          'button',
          { type: 'button', className: 'danger', ariaLabel: `Quitar a la jugadora ${index + 1}` },
          'Quitar',
        );
        remove.addEventListener('click', () => {
          rows = rows.filter((other) => other !== row);
          render();
          commit();
        });
        return element(
          'li',
          { className: 'player-row' },
          number,
          name,
          element(
            'div',
            { className: 'player-actions' },
            element('label', { className: 'choice' }, libero, element('span', {}, 'Líbero')),
            move('Subir', -1),
            move('Bajar', 1),
            remove,
          ),
        );
      }),
    );
  };

  add.addEventListener('click', () => {
    const used = new Set(rows.map(({ number }) => Number(number)));
    let next = 1;
    while (used.has(next) && next < MAX_PLAYER_NUMBER) next++;
    rows.push({ number: String(next), name: '', libero: false });
    render();
    commit();
    [...list.querySelectorAll<HTMLInputElement>('input[placeholder="Nombre"]')].at(-1)?.focus();
  });

  render();
  check();
  return element(
    'div',
    { className: 'players-editor', role: 'group', ariaLabel: `Jugadoras del equipo ${id}` },
    element('span', { className: 'group-title' }, 'Jugadoras (alineación)'),
    list,
    count,
    errors,
    add,
  );
}

function logoControls(
  store: ProjectStore,
  id: TeamId,
  signal: AbortSignal,
  save: (logo: Team['logo']) => void,
): HTMLElement {
  const preview = element('img', { className: 'logo-preview', alt: `Escudo del equipo ${id}` });
  const none = element('p', { className: 'muted' }, 'Sin escudo.');
  const input = element('input', {
    type: 'file',
    accept: '.png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml',
  });
  const error = errorMessage(`team-${id}-logo-error`, input);
  const remove = element('button', { type: 'button', className: 'danger' }, 'Quitar escudo');

  let url = '';
  const release = () => {
    if (url) URL.revokeObjectURL(url);
    url = '';
  };
  const show = () => {
    const logo = store.state.project!.teams[id].logo;
    release();
    if (logo) {
      url = URL.createObjectURL(new Blob([logo.png], { type: 'image/png' }));
      preview.src = url;
    }
    preview.hidden = !logo;
    remove.hidden = !logo;
    none.hidden = !!logo;
  };
  signal.addEventListener('abort', release);

  /** Solo cuenta lo último que se ha pedido: una carga lenta no debe pisar lo posterior. */
  let requests = 0;

  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    // Para poder volver a elegir el mismo archivo.
    input.value = '';
    const request = ++requests;
    error('');
    const result = await loadLogo(file);
    // Al salir de la vista puede haber otro proyecto abierto.
    if (signal.aborted || request !== requests) return;
    if (!result.ok) {
      error(`«${file.name}»: ${result.error}`);
      return;
    }
    save(result.logo);
    show();
  });

  remove.addEventListener('click', () => {
    requests++;
    error('');
    save(null);
    show();
    input.focus();
  });

  show();
  return element(
    'div',
    { className: 'logo' },
    field('Escudo (PNG, JPEG, WebP o SVG, hasta 10 MB)', input),
    error.node,
    preview,
    none,
    remove,
  );
}
