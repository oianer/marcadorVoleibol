import { element } from '../components/element';
import {
  choice,
  groupFooter,
  numberInput,
  readNumber,
  row,
  segmented,
  segmentedRow,
} from '../components/field';
import { defaultSetRules } from '../domain/create-project';
import { currentState, playAllSetsProblem } from '../domain/match-state';
import type { InitialState, MatchRules, Score, TeamId } from '../domain/project';
import { isFriendly, MAX_FRIENDLY_SETS, MAX_TIMEOUTS, previousSetsWon } from '../domain/volleyball-rules';
import type { ProjectStore } from '../services/project-store';
import { checkSets, officialRulesText, ruleKey, SET_NUMBER_KEY, scoreKey, type Problems } from './sets-check';

const TEAMS: readonly TeamId[] = ['A', 'B'];

/**
 * Reglas de cada set y estado desde el que empieza el proyecto. Como unas dependen del otro,
 * se validan juntos y se guardan en cuanto el conjunto es válido.
 */
export function createSetsView(store: ProjectStore): HTMLElement {
  const { rules, initialState, teams, events } = store.state.project!;
  const { bestOf } = rules;
  const friendly = isFriendly(bestOf);
  const { previousSets } = initialState;

  const ruleInputs = rules.sets.map((set, index) => ({
    targetPoints: numberInput(set.targetPoints, 1),
    minLead: numberInput(set.minLead, 1),
    maxTimeouts: numberInput(set.maxTimeouts, 0, MAX_TIMEOUTS),
    number: index + 1,
  }));
  // Cada campo con su clave, para marcar los que fallan.
  const fields = new Map<string, HTMLInputElement>();
  ruleInputs.forEach((set, index) => {
    fields.set(ruleKey(index, 'targetPoints'), set.targetPoints);
    fields.set(ruleKey(index, 'minLead'), set.minLead);
    fields.set(ruleKey(index, 'maxTimeouts'), set.maxTimeouts);
  });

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
  const ruleRows = ruleInputs.flatMap((set) => [
    heading(friendly ? 'Todos los sets' : `Set ${set.number}`),
    row('Puntos', set.targetPoints),
    row('Diferencia', set.minLead),
    row('Tiempos muertos', set.maxTimeouts),
  ]);

  // Un amistoso no tiene un último set: el número se escribe, de 1 a 99.
  const setNumber = friendly ? freeSetNumber(initialState.setNumber) : officialSetNumber();
  if (setNumber.input) fields.set(SET_NUMBER_KEY, setNumber.input);

  const previousKind = segmented(
    'Sets anteriores',
    'previous',
    [
      ['results', 'Con sus resultados'],
      ['won', 'Solo cuántos ganó cada equipo'],
    ],
    previousSets.kind,
  );
  // Una fila por set, con los puntos de los dos equipos juntos.
  // Se crean al hacer falta: en un amistoso puede haber hasta 98 sets anteriores.
  const results: ReturnType<typeof scorePair>[] = [];
  const resultsHost = element('div', { className: 'sets-results' });
  const showResultRows = (count: number) => {
    while (results.length < count) {
      const index = results.length;
      const score = previousSets.kind === 'results' ? previousSets.results[index] : undefined;
      const result = scorePair(`Set ${index + 1}`, `results.${index}`, score);
      results.push(result);
      resultsHost.append(result.node);
    }
  };
  const won = scorePair('Sets ganados', 'won', previousSets.kind === 'won' ? previousSets.won : undefined);
  const previousRows = [
    heading('Sets anteriores'),
    segmentedRow('Cómo se indican', previousKind),
    element(
      'div',
      { className: 'ios-row score-caption', ariaHidden: 'true' },
      `${teams.A.name} – ${teams.B.name}`,
    ),
    resultsHost,
    won.node,
  ];

  const score = scoreInputs('Marcador inicial', 'score', initialState.score);
  const timeouts = scoreInputs('Tiempos muertos ya pedidos', 'timeouts', initialState.timeouts);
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
    setNumber.reset();
    score.clear();
    timeouts.clear();
  });

  // «Jugar todos los sets» (T4): solo en 3 y 5. Se puede cambiar mientras el partido lo permita (T3).
  const allSets = element('input', { type: 'checkbox', checked: rules.playAllSets === true });
  const allSetsError = element('p', { id: 'sets-all-sets-error', className: 'error', role: 'alert' });
  const rulesText = element('p', {}, officialRulesText(bestOf, allSets.checked));
  allSets.addEventListener('input', () => {
    const problem = playAllSetsProblem(
      currentState(store.state.project!),
      { bestOf },
      allSets.checked,
    );
    if (problem) allSets.checked = !allSets.checked;
    allSetsError.textContent = problem ?? '';
    allSets.ariaInvalid = problem ? 'true' : null;
    rulesText.textContent = officialRulesText(bestOf, allSets.checked);
  });

  // El aviso de cada opción, al pie de su recuadro.
  const rulesErrors = element('p', { id: 'sets-rules-error', className: 'error', role: 'alert' });
  const startErrors = element('p', { id: 'sets-start-error', className: 'error', role: 'alert' });
  const summary = element('p', { className: 'muted', role: 'status' });

  const showVisibleFields = () => {
    ruleRows.forEach((node) => (node.hidden = !custom.checked));
    stateRows.forEach((node) => (node.hidden = !midMatch.checked));
    summary.hidden = !midMatch.checked;
    const played = setNumber.played();
    showResultRows(played);
    previousRows.forEach((node) => (node.hidden = !midMatch.checked || played === 0));
    const asResults = previousKind.value === 'results';
    results.forEach((result, index) => (result.node.hidden = !asResults || index >= played));
    won.node.hidden = asResults;
  };

  /** Lo que hay escrito. Un campo vacío es `NaN`. */
  const read = (): { rules: MatchRules; initialState: InitialState } => {
    const number = setNumber.read();
    return {
      rules: {
        bestOf,
        sets: ruleInputs.map((set) => ({
          targetPoints: readNumber(set.targetPoints),
          minLead: readNumber(set.minLead),
          maxTimeouts: readNumber(set.maxTimeouts),
        })),
        ...(allSets.checked && { playAllSets: true }),
      },
      initialState: {
        setNumber: number,
        previousSets:
          previousKind.value === 'won' && number > 1
            ? { kind: 'won', won: won.read() }
            : { kind: 'results', results: results.slice(0, setNumber.played()).map((r) => r.read()) },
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

  const showErrors = (problems: { rules: Problems; start: Problems }) => {
    const show = (node: HTMLElement, { messages }: Problems) =>
      node.replaceChildren(
        ...(messages.length
          ? [
              element('span', {}, 'Los cambios no se guardan hasta corregir esto:'),
              ...messages.map((message) => element('span', {}, message)),
            ]
          : []),
      );
    show(rulesErrors, problems.rules);
    show(startErrors, problems.start);
    // Los campos que fallan, marcados y unidos al aviso de su opción.
    const failing = new Map<string, string>([
      ...problems.rules.fields.map((key) => [key, rulesErrors.id] as const),
      ...problems.start.fields.map((key) => [key, startErrors.id] as const),
    ]);
    for (const [key, input] of fields) {
      const errorId = failing.get(key);
      input.ariaInvalid = errorId ? 'true' : null;
      if (errorId) input.setAttribute('aria-describedby', errorId);
      else input.removeAttribute('aria-describedby');
    }
    summary.hidden = !midMatch.checked || problems.rules.messages.length + problems.start.messages.length > 0;
  };

  const apply = () => {
    showVisibleFields();
    const setup = read();
    const problems = checkSets(setup);
    showErrors(problems);
    if (problems.rules.messages.length + problems.start.messages.length > 0) return;
    showSummary(setup);
    store.update((project) => ({ ...project, ...setup }));
  };

  const stateRows = [
    heading('Estado inicial'),
    setNumber.node,
    segmentedRow('Saca', serving),
    ...score.nodes,
    ...timeouts.nodes,
    ...previousRows,
  ];

  const intro = [
    ...(events.length > 0
      ? [
          'Ya hay eventos registrados: los sets empezados conservan sus reglas, su marcador ' +
            'inicial y su saque.',
        ]
      : []),
    ...(friendly
      ? [
          'Amistoso: sets a 25 con 2 de diferencia; el partido termina cuando se indique. ' +
            'Dos tiempos muertos por set y equipo.',
          'El formato se cambia en Partido.',
        ]
      : [
          'Reglas oficiales de voleibol: sets a 25 puntos, salvo el último, a 15, siempre con ' +
            'diferencia de 2. Dos tiempos muertos por set y equipo.',
        ]),
  ];

  const form = element(
    'form',
    { className: 'sets-view', noValidate: true },
    element(
      'div',
      { className: 'sets-intro' },
      ...intro.map((text) => element('p', {}, text)),
      ...(friendly ? [] : [rulesText]),
    ),
    element(
      'div',
      { className: 'sets-options' },
      ...(friendly
        ? []
        : [
            element(
              'section',
              { className: 'sets-options__all', ariaLabel: 'Final del partido' },
              element('div', { className: 'ios-list' }, choice(allSets, 'Jugar todos los sets'), allSetsError),
            ),
          ]),
      element(
        'section',
        { ariaLabel: 'Reglas' },
        element(
          'div',
          { className: 'ios-list' },
          choice(custom, 'Este partido usa otras reglas'),
          ...ruleRows,
          rulesErrors,
        ),
      ),
      element(
        'section',
        { ariaLabel: 'Inicio del vídeo' },
        element(
          'div',
          { className: 'ios-list' },
          choice(midMatch, 'El vídeo no empieza al principio del partido'),
          ...stateRows,
          startErrors,
        ),
        groupFooter(summary),
      ),
    ),
  );

  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', apply);
  showVisibleFields();
  const saved = { rules, initialState };
  showSummary(saved);
  showErrors(checkSets(saved));
  return form;

  /** «Empieza en el set» con un botón por set, en un partido al mejor de 3 o de 5. */
  function officialSetNumber() {
    const control = segmented(
      'Empieza en el set',
      'set-number',
      rules.sets.map((_, index) => [String(index + 1), String(index + 1)] as const),
      String(initialState.setNumber),
    );
    return {
      node: segmentedRow('Empieza en el set', control),
      input: undefined as HTMLInputElement | undefined,
      read: () => Number(control.value),
      played: () => Number(control.value) - 1,
      reset: () => (control.value = '1'),
    };
  }

  /** «Empieza en el set» como número, en un amistoso. */
  function freeSetNumber(value: number) {
    const input = numberInput(value, 1, MAX_FRIENDLY_SETS);
    return {
      node: row('Empieza en el set', input, 'short'),
      input,
      read: () => readNumber(input),
      // Con el campo vacío o fuera de rango, no se muestra ninguna fila hasta corregirlo.
      played: () => {
        const number = readNumber(input);
        return Number.isInteger(number) && number >= 1 ? Math.min(number, MAX_FRIENDLY_SETS) - 1 : 0;
      },
      reset: () => (input.value = '1'),
    };
  }

  /** Título de un bloque de filas dentro del recuadro de una opción. */
  function heading(title: string): HTMLElement {
    return element('div', { className: 'ios-list__heading' }, title);
  }

  /** Bajo un título, una fila por equipo. */
  function scoreInputs(title: string, group: string, value: Score | undefined) {
    const inputs = { A: numberInput(value?.A, 0), B: numberInput(value?.B, 0) };
    for (const team of TEAMS) fields.set(scoreKey(group, team), inputs[team]);
    return {
      nodes: [heading(title), ...TEAMS.map((team) => row(teams[team].name, inputs[team]))],
      read: (): Score => ({ A: readNumber(inputs.A), B: readNumber(inputs.B) }),
      clear: () => TEAMS.forEach((team) => (inputs[team].value = '0')),
    };
  }

  /** Una sola fila: la etiqueta y, a su derecha, los puntos de los dos equipos. */
  function scorePair(label: string, group: string, value: Score | undefined) {
    const inputs = { A: numberInput(value?.A, 0), B: numberInput(value?.B, 0) };
    for (const team of TEAMS) {
      fields.set(scoreKey(group, team), inputs[team]);
      inputs[team].ariaLabel = `${label}, ${teams[team].name}`;
    }
    return {
      node: element(
        'div',
        { className: 'ios-row' },
        element('span', { className: 'ios-row__label' }, label),
        element('span', { className: 'score-pair' }, inputs.A, element('span', { ariaHidden: 'true' }, '–'), inputs.B),
      ),
      read: (): Score => ({ A: readNumber(inputs.A), B: readNumber(inputs.B) }),
    };
  }
}

/** Lo que se da por hecho si no se dice otra cosa: set 1, 0-0 y sin tiempos muertos pedidos. */
function startsAtBeginning({ setNumber, score, timeouts }: InitialState): boolean {
  const zero = ({ A, B }: Score) => A === 0 && B === 0;
  return setNumber === 1 && zero(score) && zero(timeouts);
}
