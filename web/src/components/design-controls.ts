// Los ajustes de un diseño. Cada cambio válido se aplica al momento.
import {
  FONT_FAMILIES,
  type Finish,
  type FontFamily,
  type HorizontalAnchor,
  type NameStyle,
  type Project,
  type ScoreboardDesign,
  type TeamId,
  type VerticalAnchor,
} from '../domain/project';
import { element } from './element';
import {
  choice,
  errorMessage,
  groupFooter,
  listGroup,
  numberInput,
  radio,
  readNumber,
  row,
  segmented,
  segmentedRow,
} from './field';

type Change = (change: (design: ScoreboardDesign) => Partial<ScoreboardDesign>) => void;

const TEAMS: readonly TeamId[] = ['A', 'B'];

const LAYOUTS = [
  ['horizontal', 'Horizontal'],
  ['compact', 'Apilado'],
] as const;

const FINISHES = [
  ['broadcast', 'Televisivo'],
  ['flat', 'Plano'],
] as const satisfies readonly (readonly [Finish, string])[];

const NAME_STYLES: Record<NameStyle, string> = {
  full: 'Nombre completo',
  abbreviation: 'Abreviatura',
  short: 'Nombre corto',
};

const COLORS = [
  { key: 'primary', label: 'Principal' },
  { key: 'secondary', label: 'Secundario' },
  { key: 'background', label: 'Fondo' },
  { key: 'text', label: 'Texto' },
] as const;

const VERTICAL: Record<VerticalAnchor, string> = {
  top: 'Arriba',
  middle: 'En medio',
  bottom: 'Abajo',
};
const HORIZONTAL: Record<HorizontalAnchor, string> = {
  left: 'a la izquierda',
  center: 'en el centro',
  right: 'a la derecha',
};

/**
 * `design` da los valores de partida; los cambios se piden a `change`. `showPosition` refleja la
 * posición cuando se mueve el marcador en la vista previa. `previewRows` («Resolución» y «Momento»)
 * son de la vista previa y van al final de «Formato».
 */
export function createDesignControls(
  { teams, initialState }: Pick<Project, 'teams' | 'initialState'>,
  design: ScoreboardDesign,
  change: Change,
  previewRows: readonly HTMLElement[] = [],
): { nodes: HTMLElement[]; showPosition: (position: ScoreboardDesign['position']) => void } {
  const check = (label: string, checked: boolean, apply: (checked: boolean) => void) => {
    const input = element('input', { type: 'checkbox', checked });
    input.addEventListener('change', () => apply(input.checked));
    return choice(input, label);
  };

  const color = (label: string, value: string, apply: (value: string) => void) => {
    const input = element('input', { type: 'color', value });
    input.addEventListener('input', () => apply(input.value));
    return row(label, input);
  };

  /**
   * «Principal» y «Secundario» van anidados bajo «Usar los colores de cada equipo» y se ven solo con
   * él desactivado. «Fondo» y «Texto» van después, sin sangría y siempre visibles, porque se usan en
   * la caja y en la presentación; ocultar no cambia el valor.
   */
  const generalColors = COLORS.map(({ key, label }) => {
    const node = color(label, design.colors[key], (value) =>
      change(({ colors }) => ({ colors: { ...colors, [key]: value } })),
    );
    const nested = key === 'primary' || key === 'secondary';
    if (nested) node.classList.add('ios-row--nested');
    return { nested, node };
  });
  const showGeneralColors = (useTeamColors: boolean) => {
    for (const { nested, node } of generalColors) node.hidden = useTeamColors && nested;
  };
  showGeneralColors(design.useTeamColors);

  const number = (
    key: string,
    label: string,
    value: number,
    [min, max]: readonly [number, number],
    apply: (value: number) => void,
    step = '1',
  ) => {
    const input = numberInput(value, min);
    input.max = String(max);
    input.step = step;
    input.inputMode = step === '1' ? 'numeric' : 'decimal';
    const error = errorMessage(`design-${key}-error`, input);
    input.addEventListener('input', () => {
      const typed = readNumber(input);
      const valid = typed >= min && typed <= max;
      error(valid ? '' : `Entre ${min} y ${max}.`);
      if (valid) apply(typed);
    });
    const set = (shown: number) => {
      input.value = String(shown);
      error('');
    };
    return Object.assign(element('div', {}, row(label, input), error.node), { set });
  };

  const layout = segmented('Formato', 'design-layout', LAYOUTS, design.layout);
  layout.node.addEventListener('change', () => change(() => ({ layout: layout.value })));

  const perTeam = (key: 'name' | 'logo', label: string) =>
    TEAMS.map((id) =>
      check(`${label} de ${teams[id].name}`, design.visible[key][id], (checked) =>
        change(({ visible }) => ({
          visible: { ...visible, [key]: { ...visible[key], [id]: checked } },
        })),
      ),
    );

  const whole = (
    key: 'score' | 'setsWon' | 'serve' | 'timeouts' | 'timeoutNotice' | 'previousSets',
    label: string,
    changed?: (checked: boolean) => void,
  ) =>
    check(label, design.visible[key], (checked) => {
      change(({ visible }) => ({ visible: { ...visible, [key]: checked } }));
      changed?.(checked);
    });

  const { previousSets } = initialState;
  const resultsMissing = previousSets.kind === 'won' && previousSets.won.A + previousSets.won.B > 0;
  const missingResults = element('p', { className: 'notice', role: 'status' });
  const showMissingResults = (shown: boolean) => {
    missingResults.textContent =
      shown && resultsMissing
        ? '⚠ Faltan los resultados de los sets anteriores al vídeo y no saldrán. Escríbelos en «Marcador» antes de empezar el primer set, eligiendo «Con sus resultados».'
        : '';
  };
  showMissingResults(design.visible.previousSets);

  const nameStyle = segmented(
    'Nombre que se muestra',
    'design-name-style',
    Object.entries(NAME_STYLES) as [NameStyle, string][],
    design.nameStyle,
  );
  nameStyle.node.addEventListener('change', () => change(() => ({ nameStyle: nameStyle.value })));

  const finish = segmented('Acabado', 'design-finish', FINISHES, design.finish ?? 'flat');
  finish.node.addEventListener('change', () => change(() => ({ finish: finish.value })));

  const font = element(
    'select',
    {},
    ...FONT_FAMILIES.map((family) => element('option', { value: family }, family)),
  );
  font.value = design.fontFamily;
  font.addEventListener('change', () => change(() => ({ fontFamily: font.value as FontFamily })));

  const size = (key: keyof ScoreboardDesign['sizes'], label: string, min: number, max: number) =>
    number(`size-${key}`, label, design.sizes[key], [min, max], (value) =>
      change(({ sizes }) => ({ sizes: { ...sizes, [key]: value } })),
    );

  const twoDecimals = (value: number) => Math.round(value * 100) / 100;
  const offset = (key: 'offsetX' | 'offsetY', label: string) =>
    number(
      key,
      label,
      twoDecimals(design.position[key]),
      [0, 100],
      (value) => change(({ position }) => ({ position: { ...position, [key]: value } })),
      '0.1',
    );

  const anchors = (Object.keys(VERTICAL) as VerticalAnchor[]).flatMap((vertical) =>
    (Object.keys(HORIZONTAL) as HorizontalAnchor[]).map((horizontal) => {
      const anchor = `${vertical}-${horizontal}` as const;
      const input = radio('design-anchor', design.position.anchor === anchor);
      input.ariaLabel = input.title = `${VERTICAL[vertical]} ${HORIZONTAL[horizontal]}`;
      input.addEventListener('change', () =>
        change(({ position }) => ({ position: { ...position, anchor } })),
      );
      return Object.assign(input, { value: anchor });
    }),
  );
  const offsetX = offset('offsetX', 'Horizontal');
  const offsetY = offset('offsetY', 'Vertical');

  const section = (...children: HTMLElement[]) =>
    element('form', { noValidate: true, onsubmit: (event) => event.preventDefault() }, ...children);

  const nodes = [
    section(
      listGroup(
        'Formato',
        segmentedRow('Formato', layout),
        segmentedRow('Nombre que se muestra', nameStyle),
        ...previewRows,
      ),
    ),
    section(
      listGroup(
        'Se muestra',
        ...perTeam('name', 'Nombre'),
        ...perTeam('logo', 'Escudo'),
        whole('score', 'Puntuaciones'),
        whole('setsWon', 'Sets ganados'),
        whole('serve', 'Saque'),
        whole('timeouts', 'Marcas de tiempos muertos'),
        whole('timeoutNotice', 'Letrero de tiempo muerto'),
        whole('previousSets', 'Resultado de los sets anteriores', showMissingResults),
      ),
      groupFooter(missingResults),
    ),
    section(
      listGroup(
        'Apariencia',
        check('Usar los colores de cada equipo', design.useTeamColors, (useTeamColors) => {
          showGeneralColors(useTeamColors);
          change(() => ({ useTeamColors }));
        }),
        ...generalColors.map(({ node }) => node),
        row('Tipografía', font),
        segmentedRow('Acabado', finish),
      ),
    ),
    section(
      listGroup(
        'Tamaños',
        size('score', 'Números', 12, 200),
        size('name', 'Nombres', 8, 150),
        size('logo', 'Escudos', 8, 250),
      ),
    ),
    section(
      listGroup(
        'Caja',
        number('opacity', 'Opacidad (%)', Math.round(design.opacity * 100), [0, 100], (value) =>
          change(() => ({ opacity: value / 100 })),
        ),
        number('radius', 'Radio de las esquinas', design.radius, [0, 100], (radius) =>
          change(() => ({ radius })),
        ),
        number('gap', 'Separación', design.gap, [0, 60], (gap) => change(() => ({ gap }))),
        number('border', 'Grosor del borde', design.border.width, [0, 20], (width) =>
          change(({ border }) => ({ border: { ...border, width } })),
        ),
        color('Color del borde', design.border.color, (value) =>
          change(({ border }) => ({ border: { ...border, color: value } })),
        ),
      ),
    ),
    section(
      listGroup(
        'Posición y escala',
        element(
          'div',
          { className: 'ios-row' },
          element('span', { className: 'ios-row__label', ariaHidden: 'true' }, 'Posición'),
          element(
            'div',
            { className: 'anchor-grid', role: 'group', ariaLabel: 'Posición' },
            // La etiqueta agranda la zona de pulsación.
            ...anchors.map((input) => element('label', {}, input)),
          ),
        ),
        element('p', { className: 'ios-row anchor-note' }, 'Distancia al borde (% del vídeo)'),
        offsetX,
        offsetY,
        number('scale', 'Escala (%)', Math.round(design.scale * 100), [10, 400], (value) =>
          change(() => ({ scale: value / 100 })),
        ),
      ),
    ),
  ];

  return {
    nodes,
    showPosition(position) {
      for (const input of anchors) input.checked = input.value === position.anchor;
      offsetX.set(twoDecimals(position.offsetX));
      offsetY.set(twoDecimals(position.offsetY));
    },
  };
}
