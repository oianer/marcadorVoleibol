import { confirmDialog } from '../components/confirm-dialog';
import { element } from '../components/element';
import { createDesignControls } from '../components/design-controls';
import { createDesignPreview } from '../components/design-preview';
import { errorMessage, listGroup, row } from '../components/field';
import { scoreboardIcon } from '../components/icons';
import { createOverlayVisibility } from '../components/overlay-visibility';
import {
  activeDesign,
  addDesign,
  duplicateActiveDesign,
  removeDesign,
  selectDesign,
  updateActiveDesign,
} from '../domain/designs';
import type { Project } from '../domain/project';
import type { ProjectStore } from '../services/project-store';
import type { AppContext } from './app-context';
import { createPresentationCard } from './presentation-card';
import { projectHash } from './routes';

/** Diseño del marcador: los guardados, sus ajustes, la vista previa, cuándo se ve y la portada. */
export function createDesignView(
  store: ProjectStore,
  signal: AbortSignal,
  context: AppContext,
): HTMLElement {
  const { player } = context;
  const project = () => store.state.project!;
  const controls = element('div', { className: 'design-controls' });
  let showPosition: ReturnType<typeof createDesignControls>['showPosition'];
  const preview = createDesignPreview(project(), signal, player, {
    moving: (position) => showPosition(position),
    moved: (position) => {
      store.update((current) => updateActiveDesign(current, () => ({ position })));
      showPosition(position);
    },
  });

  const saved = element('select');
  const name = element('input', { autocomplete: 'off' });
  const nameError = errorMessage('design-name-error', name);
  const add = element('button', { type: 'button', className: 'button button--tinted' }, 'Nuevo');
  const duplicate = element('button', { type: 'button', className: 'button button--tinted' }, 'Duplicar');
  const remove = element('button', { type: 'button', className: 'button button--destructive' }, 'Eliminar');

  const showNames = () => {
    const { designs, activeDesignId } = project();
    saved.replaceChildren(
      ...designs.map((design) => element('option', { value: design.id }, design.name)),
    );
    saved.value = activeDesignId;
  };

  /** Al cambiar de diseño hay que rehacer los controles con sus valores. */
  const showDesign = () => {
    const design = activeDesign(project());
    showNames();
    name.value = design.name;
    nameError('');
    remove.disabled = project().designs.length === 1;
    remove.title = remove.disabled ? 'Es el único diseño: no se puede eliminar.' : '';
    const settings = createDesignControls(project(), design, (change) => {
      store.update((current) => updateActiveDesign(current, change));
      preview.show(activeDesign(project()));
    });
    showPosition = settings.showPosition;
    controls.replaceChildren(...settings.nodes);
    preview.show(design);
  };

  const apply = (change: (current: Project) => Project) => {
    store.update(change);
    showDesign();
  };

  saved.addEventListener('change', () => apply((current) => selectDesign(current, saved.value)));
  add.addEventListener('click', () => apply(addDesign));
  duplicate.addEventListener('click', () => apply(duplicateActiveDesign));
  remove.addEventListener('click', async () => {
    const design = activeDesign(project());
    const confirmed = await confirmDialog(`¿Eliminar el diseño «${design.name}»?`, 'Eliminar');
    if (!confirmed || signal.aborted) return;
    apply((current) => removeDesign(current, design.id));
  });
  name.addEventListener('input', () => {
    const value = name.value.trim();
    nameError(value ? '' : 'El nombre es obligatorio; se conserva el anterior.');
    if (!value) return;
    store.update((current) => updateActiveDesign(current, () => ({ name: value })));
    showNames();
  });

  showDesign();
  return element(
    'div',
    { className: 'design-view' },
    element(
      'form',
      { className: 'design-view__saved', onsubmit: (event) => event.preventDefault() },
      listGroup(
        'Diseño',
        row('Diseño en uso', saved),
        row('Nombre del diseño', name),
        nameError.node,
        element('div', { className: 'ios-row actions' }, add, duplicate, remove),
      ),
    ),
    // En estrecho no se ve la columna: así la vista previa queda fija mientras se baja.
    element(
      'div',
      { className: 'design-view__preview' },
      ...preview.nodes,
      element(
        'a',
        {
          className: 'button button--tinted design-view__scoreboard',
          href: projectHash(project().id, 'scoreboard'),
        },
        scoreboardIcon(),
        'Modificar valores marcador',
      ),
      createPresentationCard(store, signal, context),
    ),
    element('div', { className: 'design-view__controls' }, controls, createOverlayVisibility(store)),
  );
}
