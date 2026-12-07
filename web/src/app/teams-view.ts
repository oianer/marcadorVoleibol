import { element } from '../components/element';
import { errorMessage, field, group } from '../components/field';
import type { Team, TeamColors, TeamId } from '../domain/project';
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
