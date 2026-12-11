import { element } from '../components/element';
import {
  choice,
  groupFooter,
  listGroup,
  numberInput,
  readNumber,
  row,
  segmented,
  segmentedRow,
} from '../components/field';
import { defaultSetRules } from '../domain/create-project';
import type { InitialState, MatchRules, Score, TeamId } from '../domain/project';
import { MAX_TIMEOUTS, previousSetsWon, validateInitialState } from '../domain/volleyball-rules';
import type { ProjectStore } from '../services/project-store';

const TEAMS: readonly TeamId[] = ['A', 'B'];

/**
 * Reglas de cada set y estado desde el que empieza el proyecto. Como unas dependen del otro,
 * se validan juntos y se guardan en cuanto el conjunto es válido.
 */
export function createSetsView(store: ProjectStore): HTMLElement {
  const { rules, initialState, teams, events } = store.state.project!;
  const { bestOf } = rules;
  const { previousSets } = initialState;

  const ruleInputs = rules.sets.map((set, index) => ({
    targetPoints: numberInput(set.targetPoints, 1),
    minLead: numberInput(set.minLead, 1),
    maxTimeouts: numberInput(set.maxTimeouts, 0, MAX_TIMEOUTS),
    number: index + 1,
  }));

  // Las oficiales se dan por buenas; las casillas de cada set solo se ven si no valen.
  const official = defaultSetRules(bestOf);
  const custom = element('input', {
    type: 'checkbox',
    checked: rules.sets.some((set, index) => {
      const { targetPoints, minLead, maxTimeouts } = official[index]!;
      return (
        set.targetPoints !== targetPoints ||
        set.minLead !== minLead ||
        set.maxTimeouts !== maxTimeouts
      );
    }),
  });
  custom.addEventListener('input', () => {
    if (custom.checked) return;
    official.forEach((set, index) => {
      const inputs = ruleInputs[index]!;
      inputs.targetPoints.value = String(set.targetPoints);
      inputs.minLead.value = String(set.minLead);
      inputs.maxTimeouts.value = String(set.maxTimeouts);
    });
  });
  const ruleFields = element(
    'div',
    { className: 'rule-fields' },
    ...ruleInputs.map((set) =>
      listGroup(
        `Set ${set.number}`,
        row('Puntos', set.targetPoints),
        row('Diferencia', set.minLead),
        row('Tiempos muertos', set.maxTimeouts),
      ),
    ),
  );

  const setNumber = segmented(
    'Empieza en el set',
    'set-number',
    rules.sets.map((_, index) => [String(index + 1), String(index + 1)] as const),
    String(initialState.setNumber),
  );

  const previousKind = segmented(
    'Sets anteriores',
    'previous',
    [
      ['results', 'Con sus resultados'],
      ['won', 'Solo cuántos ganó cada equipo'],
    ],
    previousSets.kind,
  );
  const results = Array.from({ length: bestOf - 1 }, (_, index) => {
    const score = previousSets.kind === 'results' ? previousSets.results[index] : undefined;
    return scoreInputs(`Resultado del set ${index + 1}`, score);
  });
  const won = scoreInputs(
    'Sets ganados',
    previousSets.kind === 'won' ? previousSets.won : undefined,
  );
  const previous = element(
    'div',
    {},
    listGroup('Sets anteriores', segmentedRow('Cómo se indican', previousKind)),
    ...results.map((result) => result.node),
    won.node,
  );

  const score = scoreInputs('Marcador inicial', initialState.score);
  const timeouts = scoreInputs('Tiempos muertos ya pedidos', initialState.timeouts);
  const serving = segmented(
    'Saca',
    'serving',
    TEAMS.map((team) => [team, teams[team].name] as const),
    initialState.serving,
  );

  // Si no se marca, el vídeo empieza en el set 1 con 0-0; quién saca se elige también en «Marcador».
  const midMatch = element('input', {
    type: 'checkbox',
    checked: !startsAtBeginning(initialState),
  });
  midMatch.addEventListener('input', () => {
    if (midMatch.checked) return;
    setNumber.value = '1';
    score.clear();
    timeouts.clear();
  });

  const errors = element('div', { className: 'error', role: 'alert' });
  const summary = element('p', { className: 'muted', role: 'status' });

  const showVisibleFields = () => {
    ruleFields.hidden = !custom.checked;
    stateBox.hidden = !midMatch.checked;
    const played = Number(setNumber.value) - 1;
    previous.hidden = played === 0;
    const asResults = previousKind.value === 'results';
    results.forEach((result, index) => (result.node.hidden = !asResults || index >= played));
    won.node.hidden = asResults;
  };

  /** Lo que hay escrito. Un campo vacío es `NaN`. */
  const read = (): { rules: MatchRules; initialState: InitialState } => {
    const number = Number(setNumber.value);
    return {
      rules: {
        bestOf,
        sets: ruleInputs.map((set) => ({
          targetPoints: readNumber(set.targetPoints),
          minLead: readNumber(set.minLead),
          maxTimeouts: readNumber(set.maxTimeouts),
        })),
      },
      initialState: {
        setNumber: number,
        previousSets:
          previousKind.value === 'won' && number > 1
            ? { kind: 'won', won: won.read() }
            : { kind: 'results', results: results.slice(0, number - 1).map((r) => r.read()) },
        score: score.read(),
        timeouts: timeouts.read(),
        serving: serving.value,
      },
    };
  };

  const showSummary = (setup: { rules: MatchRules; initialState: InitialState }) => {
    const { initialState: initial } = setup;
    const sets = previousSetsWon(initial.previousSets, setup.rules);
    summary.textContent =
      `Empieza en el set ${initial.setNumber}, con ${sets.A}-${sets.B} en sets, ` +
      `${initial.score.A}-${initial.score.B} en puntos y saque de ${teams[initial.serving].name}.`;
  };

  const showErrors = (reasons: string[]) => {
    errors.replaceChildren(
      ...(reasons.length
        ? [
            element('p', {}, 'Los cambios no se guardan hasta corregir esto:'),
            element('ul', {}, ...reasons.map((reason) => element('li', {}, reason))),
          ]
        : []),
    );
    summary.hidden = reasons.length > 0;
  };

  const apply = () => {
    showVisibleFields();
    const setup = read();
    const reasons = hasEmptyField(setup)
      ? ['Completa con números todos los campos.']
      : validateInitialState(setup.rules, setup.initialState);
    showErrors(reasons);
    if (reasons.length > 0) return;
    showSummary(setup);
    store.update((project) => ({ ...project, ...setup }));
  };

  const stateBox = element(
    'div',
    {},
    listGroup('Estado inicial', segmentedRow('Empieza en el set', setNumber), segmentedRow('Saca', serving)),
    score.node,
    timeouts.node,
    previous,
    groupFooter(summary),
  );

  const intro = [
    ...(events.length > 0
      ? [
          'Ya hay eventos registrados: los sets empezados conservan sus reglas, su marcador ' +
            'inicial y su saque.',
        ]
      : []),
    'Reglas oficiales de voleibol: sets a 25 puntos, salvo el último, a 15, siempre con ' +
      'diferencia de 2. Dos tiempos muertos por set y equipo.',
    `Partido al mejor de ${bestOf} sets. El formato se cambia en Partido.`,
  ];

  const form = element(
    'form',
    { className: 'sets-view', noValidate: true },
    element('div', { className: 'sets-intro' }, ...intro.map((text) => element('p', {}, text))),
    element(
      'div',
      { className: 'sets-options' },
      element(
        'section',
        { ariaLabel: 'Reglas' },
        element('div', { className: 'ios-list' }, choice(custom, 'Este partido usa otras reglas')),
        ruleFields,
      ),
      element(
        'section',
        { ariaLabel: 'Inicio del vídeo' },
        element(
          'div',
          { className: 'ios-list' },
          choice(midMatch, 'El vídeo no empieza al principio del partido'),
        ),
        stateBox,
      ),
    ),
    errors,
  );

  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', apply);
  showVisibleFields();
  const saved = { rules, initialState };
  showSummary(saved);
  showErrors(validateInitialState(rules, initialState));
  return form;

  /** Dos campos, uno por equipo. */
  function scoreInputs(label: string, value: Score | undefined) {
    const inputs = { A: numberInput(value?.A, 0), B: numberInput(value?.B, 0) };
    return {
      node: listGroup(label, ...TEAMS.map((team) => row(teams[team].name, inputs[team]))),
      read: (): Score => ({ A: readNumber(inputs.A), B: readNumber(inputs.B) }),
      clear: () => TEAMS.forEach((team) => (inputs[team].value = '0')),
    };
  }
}

/** Lo que se da por hecho si no se dice otra cosa: set 1, 0-0 y sin tiempos muertos pedidos. */
function startsAtBeginning({ setNumber, score, timeouts }: InitialState): boolean {
  const zero = ({ A, B }: Score) => A === 0 && B === 0;
  return setNumber === 1 && zero(score) && zero(timeouts);
}

function hasEmptyField({ rules, initialState }: { rules: MatchRules; initialState: InitialState }) {
  const { previousSets, score, timeouts } = initialState;
  const scores = [
    score,
    timeouts,
    ...(previousSets.kind === 'won' ? [previousSets.won] : previousSets.results),
  ];
  return [
    ...rules.sets.flatMap((set) => [set.targetPoints, set.minLead, set.maxTimeouts]),
    ...scores.flatMap(({ A, B }) => [A, B]),
  ].some(Number.isNaN);
}
