import { element } from '../components/element';
import {
  choice,
  errorMessage,
  listGroup,
  numberInput,
  row,
} from '../components/field';
import { MAX_PLAYER_NUMBER, MAX_PLAYERS, playerProblems } from '../domain/presentation';
import type { Player, Team, TeamColors, TeamId } from '../domain/project';
import { loadLogo } from '../services/logo-loader';
import type { ProjectStore } from '../services/project-store';

/** Caracteres del nombre corto del marcador. */
const MAX_SHORT_NAME = 3;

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

  // Un nombre corto antiguo más largo se conserva entero; al editarlo ya no se puede alargar.
  const shortName = element('input', { value: team.shortName, autocomplete: 'off', maxLength: MAX_SHORT_NAME });
  shortName.addEventListener('input', () => save(() => ({ shortName: shortName.value.trim() })));

  const color = ({ key, label }: { key: keyof TeamColors; label: string }) => {
    const input = element('input', { type: 'color', value: team.colors[key] });
    input.addEventListener('input', () =>
      save(({ colors }) => ({ colors: { ...colors, [key]: input.value } })),
    );
    return row(label, input);
  };

  return element(
    'form',
    { noValidate: true, onsubmit: (event) => event.preventDefault() },
    element('h3', { className: 'team-title' }, `Equipo ${id}`),
    listGroup(
      'Nombres',
      row('Nombre', name.input, 'aligned'),
      name.message.node,
      row('Abreviatura', abbreviation.input, 'aligned'),
      abbreviation.message.node,
      row('Nombre corto para marcador (opc.)', shortName, 'short'),
    ),
    listGroup('Colores', ...COLORS.map(color)),
    logoControls(store, id, signal, (logo) => save(() => ({ logo }))),
    playerControls(id, team.players, (players) => save(() => ({ players }))),
  );
}

interface PlayerRow {
  /** Texto escrito; vacío o inválido hasta que se complete. */
  number: string;
  name: string;
  libero: boolean;
  captain: boolean;
}

/**
 * La alineación. Se edita una copia y solo se guarda cuando la lista es válida:
 * mientras no lo sea se explica por qué y se conserva lo último guardado.
 */
function playerControls(
  id: TeamId,
  saved: readonly Player[],
  save: (players: Player[]) => void,
): HTMLElement {
  let rows: PlayerRow[] = saved.map(({ number, name, libero, captain }) => ({
    number: String(number),
    name,
    libero,
    captain,
  }));
  const list = element('ul', { className: 'players ios-list' });
  const errors = element('ul', { className: 'error', role: 'alert' });
  const add = element(
    'button',
    { type: 'button', className: 'button button--tinted' },
    'Añadir a la alineación',
  );
  const count = element('p', { className: 'ios-group__footer' });

  const parsed = (): Player[] =>
    rows.map(({ number, name, libero, captain }) => ({
      number: number.trim() === '' ? NaN : Number(number),
      name: name.trim(),
      libero,
      captain,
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
    count.textContent = `${rows.length} de ${MAX_PLAYERS} en la alineación.`;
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
        number.ariaLabel = `Dorsal, fila ${index + 1}`;
        number.addEventListener('input', () => {
          row.number = number.value;
          commit();
        });
        const name = element('input', {
          value: row.name,
          autocomplete: 'off',
          ariaLabel: `Nombre, fila ${index + 1}`,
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
        const captain = element('input', {
          type: 'checkbox',
          className: 'captain',
          checked: row.captain,
        });
        captain.addEventListener('change', () => {
          // Solo hay una capitanía por equipo: marcar una quita la anterior, sin redibujar la lista.
          for (const other of rows) other.captain = false;
          row.captain = captain.checked;
          for (const box of list.querySelectorAll<HTMLInputElement>('input.captain')) {
            if (box !== captain) box.checked = false;
          }
          commit();
        });
        const move = (label: string, offset: number) => {
          const target = index + offset;
          const button = element(
            'button',
            {
              type: 'button',
              className: 'button button--tinted',
              ariaLabel: `${label} la fila ${index + 1}`,
            },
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
          {
            type: 'button',
            className: 'button button--destructive',
            ariaLabel: `Quitar la fila ${index + 1}`,
          },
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
            choice(captain, 'Capitán/a'),
            choice(libero, 'Líbero'),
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
    rows.push({ number: String(next), name: '', libero: false, captain: false });
    render();
    commit();
    [...list.querySelectorAll<HTMLInputElement>('input[placeholder="Nombre"]')].at(-1)?.focus();
  });

  render();
  check();
  return element(
    'div',
    { className: 'players-editor ios-group', role: 'group', ariaLabel: `Alineación del equipo ${id}` },
    element('span', { className: 'ios-group__title' }, 'Alineación'),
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
  const none = element('p', { className: 'ios-row muted' }, 'Sin escudo.');
  const input = element('input', {
    type: 'file',
    accept: '.png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml',
  });
  const error = errorMessage(`team-${id}-logo-error`, input);
  const remove = element(
    'button',
    { type: 'button', className: 'button button--destructive' },
    'Quitar escudo',
  );

  // La fila entera, para que sin escudo no quede vacía.
  const box = element('div', { className: 'logo ios-row' }, preview, remove);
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
    box.hidden = !logo;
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
  return listGroup(
    'Escudo',
    element(
      'label',
      { className: 'ios-row ios-row--stacked' },
      element('span', {}, 'Escudo (PNG, JPEG, WebP o SVG, hasta 10 MB)'),
      input,
    ),
    error.node,
    box,
    none,
  );
}
