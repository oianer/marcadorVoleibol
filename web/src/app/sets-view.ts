import { element } from '../components/element';
import { field } from '../components/field';
import type { InitialState, MatchRules, Score, TeamId } from '../domain/project';
import { previousSetsWon, validateInitialState } from '../domain/volleyball-rules';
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
    number: index + 1,
  }));

  const setNumber = element(
    'select',
    {},
    ...rules.sets.map((_, index) => element('option', { value: String(index + 1) }, `${index + 1}`)),
  );
  setNumber.value = String(initialState.setNumber);

  const asResults = radio('previous', previousSets.kind === 'results');
  const asWon = radio('previous', previousSets.kind === 'won');
  const results = Array.from({ length: bestOf - 1 }, (_, index) => {
    const score = previousSets.kind === 'results' ? previousSets.results[index] : undefined;
    return scoreInputs(`Resultado del set ${index + 1}`, score);
  });
  const won = scoreInputs(
    'Sets ganados',
    previousSets.kind === 'won' ? previousSets.won : undefined,
  );
  const previous = element(
    'fieldset',
    {},
    element('legend', {}, 'Sets anteriores'),
    choice(asResults, 'Con sus resultados'),
    choice(asWon, 'Solo cuántos ganó cada equipo'),
    ...results.map((result) => result.node),
    won.node,
  );

  const score = scoreInputs('Marcador inicial', initialState.score);
  const serving = TEAMS.map((team) => ({
    team,
    input: radio('serving', initialState.serving === team),
  }));

  const errors = element('div', { className: 'error', role: 'alert' });
  const summary = element('p', { className: 'muted', role: 'status' });

  const showVisibleFields = () => {
    const played = Number(setNumber.value) - 1;
    previous.hidden = played === 0;
    results.forEach((result, index) => (result.node.hidden = !asResults.checked || index >= played));
    won.node.hidden = !asWon.checked;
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
        })),
      },
      initialState: {
        setNumber: number,
        previousSets:
          asWon.checked && number > 1
            ? { kind: 'won', won: won.read() }
            : { kind: 'results', results: results.slice(0, number - 1).map((r) => r.read()) },
        score: score.read(),
        serving: serving.find(({ input }) => input.checked)!.team,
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

  const form = element(
    'form',
    { className: 'card form', noValidate: true },
    ...(events.length > 0
      ? [
          element(
            'p',
            { className: 'muted' },
            'Ya hay eventos registrados: los sets empezados conservan sus reglas, su marcador ' +
              'inicial y su saque.',
          ),
        ]
      : []),
    element(
      'p',
      { className: 'muted' },
      `Partido al mejor de ${bestOf} sets. El formato se cambia en Partido.`,
    ),
    element(
      'fieldset',
      {},
      element('legend', {}, 'Reglas de cada set'),
      ...ruleInputs.map((set) =>
        group(
          `Set ${set.number}`,
          field('Puntos', set.targetPoints),
          field('Diferencia', set.minLead),
        ),
      ),
    ),
    element(
      'fieldset',
      {},
      element('legend', {}, 'Estado inicial'),
      field('Empieza en el set', setNumber),
      score.node,
      group('Saca', ...serving.map(({ team, input }) => choice(input, teams[team].name))),
    ),
    previous,
    errors,
    summary,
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
      node: group(label, ...TEAMS.map((team) => field(teams[team].name, inputs[team]))),
      read: (): Score => ({ A: readNumber(inputs.A), B: readNumber(inputs.B) }),
    };
  }
}

function hasEmptyField({ rules, initialState }: { rules: MatchRules; initialState: InitialState }) {
  const { previousSets, score } = initialState;
  const scores =
    previousSets.kind === 'won' ? [score, previousSets.won] : [score, ...previousSets.results];
  return [
    ...rules.sets.flatMap((set) => [set.targetPoints, set.minLead]),
    ...scores.flatMap(({ A, B }) => [A, B]),
  ].some(Number.isNaN);
}

function numberInput(value: number | undefined, min: number): HTMLInputElement {
  return element('input', {
    type: 'number',
    min: String(min),
    step: '1',
    inputMode: 'numeric',
    value: value === undefined ? '' : String(value),
  });
}

function readNumber(input: HTMLInputElement): number {
  return input.value === '' ? NaN : Number(input.value);
}

function radio(name: string, checked: boolean): HTMLInputElement {
  return element('input', { type: 'radio', name, checked });
}

function choice(input: HTMLInputElement, label: string): HTMLLabelElement {
  return element('label', { className: 'choice' }, input, element('span', {}, label));
}

/** Controles relacionados bajo un mismo título, en fila. */
function group(title: string, ...controls: HTMLElement[]): HTMLElement {
  const node = element('div', { className: 'group', role: 'group', ariaLabel: title });
  node.append(element('span', { className: 'group-title' }, title), ...controls);
  return node;
}
