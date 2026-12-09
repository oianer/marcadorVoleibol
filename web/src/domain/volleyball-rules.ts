// Reglas de voleibol: el único sitio donde existen. No conocen los eventos.
import type {
  BestOf,
  InitialState,
  MatchRules,
  PreviousSets,
  Project,
  Score,
  SetRules,
  SetStartEvent,
  TeamId,
} from './project';

/** Tiempos muertos por equipo que se pueden permitir en un set, como mucho. */
export const MAX_TIMEOUTS = 5;

/** Con qué empieza un set. */
export type SetStart = SetStartEvent['payload'];

/** Un set en un momento dado. El ganador se obtiene con `setWinner`. */
export interface SetState {
  readonly setNumber: number;
  readonly rules: SetRules;
  readonly score: Score;
  readonly serving: TeamId;
  /** Tiempos muertos pedidos. */
  readonly timeouts: Score;
}

/** Cómo quedó un set terminado. */
export interface SetResult {
  readonly score: Score;
  readonly winner: TeamId;
}

// --- Set ---

export function startSet(start: SetStart): SetState {
  const { setNumber, score, serving, timeouts, targetPoints, minLead, maxTimeouts } = start;
  return { setNumber, score, serving, timeouts, rules: { targetPoints, minLead, maxTimeouts } };
}

/** Quien ha alcanzado el objetivo con la diferencia mínima, o `null` si el set continúa. */
export function setWinner(score: Score, rules: SetRules): TeamId | null {
  const leader: TeamId = score.A > score.B ? 'A' : 'B';
  const reached = score[leader] >= rules.targetPoints;
  return reached && Math.abs(score.A - score.B) >= rules.minLead ? leader : null;
}

/** Suma un punto y da el saque a quien anota. Un set ya ganado no cambia. */
export function addPoint(set: SetState, team: TeamId): SetState {
  if (setWinner(set.score, set.rules)) return set;
  return { ...set, score: addOne(set.score, team), serving: team };
}

export function changeServe(set: SetState, serving: TeamId): SetState {
  return { ...set, serving };
}

export function hasTimeoutsLeft(set: SetState, team: TeamId): boolean {
  return set.timeouts[team] < set.rules.maxTimeouts;
}

/** Suma un tiempo muerto. Si al equipo no le quedan, el set no cambia. */
export function addTimeout(set: SetState, team: TeamId): SetState {
  return hasTimeoutsLeft(set, team) ? { ...set, timeouts: addOne(set.timeouts, team) } : set;
}

// --- Partido ---

export function setsToWin(bestOf: BestOf): number {
  return (bestOf + 1) / 2;
}

export function matchWinner(setsWon: Score, bestOf: BestOf): TeamId | null {
  if (setsWon.A >= setsToWin(bestOf)) return 'A';
  if (setsWon.B >= setsToWin(bestOf)) return 'B';
  return null;
}

/** Suma un set a quien lo ha ganado; si nadie lo ha ganado, no cambia. */
export function addSetResult(setsWon: Score, score: Score, rules: SetRules): Score {
  const winner = setWinner(score, rules);
  return winner ? addOne(setsWon, winner) : setsWon;
}

/** `null` si el partido ha terminado. */
export function nextSetNumber(setsWon: Score, bestOf: BestOf): number | null {
  return matchWinner(setsWon, bestOf) ? null : setsWon.A + setsWon.B + 1;
}

// --- Estado inicial ---

/** Sets ganados antes de este proyecto. */
export function previousSetsWon(previous: PreviousSets, rules: MatchRules): Score {
  if (previous.kind === 'won') return previous.won;
  return previous.results.reduce<Score>((setsWon, score, index) => {
    const setRules = rules.sets[index];
    return setRules ? addSetResult(setsWon, score, setRules) : setsWon;
  }, { A: 0, B: 0 });
}

/** Resultados de los sets anteriores a este proyecto; ninguno si solo se sabe quién los ganó. */
export function previousSetResults(previous: PreviousSets, rules: MatchRules): SetResult[] {
  if (previous.kind === 'won') return [];
  return previous.results.flatMap((score, index) => {
    const setRules = rules.sets[index];
    const winner = setRules && setWinner(score, setRules);
    return winner ? [{ score, winner }] : [];
  });
}

/** Anota los resultados de los sets anteriores; el proyecto empieza en el siguiente. */
export function withPreviousResults(
  initial: InitialState,
  results: readonly Score[],
): InitialState {
  return {
    ...initial,
    setNumber: results.length + 1,
    previousSets: { kind: 'results', results },
  };
}

/** Lo que se propone al empezar un set; se puede modificar antes de confirmarlo. */
export function proposeSet(
  { rules, initialState }: Pick<Project, 'rules' | 'initialState'>,
  setNumber: number,
): SetStart {
  const setRules = rules.sets[setNumber - 1];
  if (!setRules) throw new RangeError(`El partido no tiene set ${setNumber}.`);
  const isFirst = setNumber === initialState.setNumber;
  return {
    ...setRules,
    setNumber,
    score: isFirst ? initialState.score : { A: 0, B: 0 },
    serving: initialState.serving,
    timeouts: isFirst ? initialState.timeouts : { A: 0, B: 0 },
  };
}

// --- Validación: devuelven los motivos del rechazo; lista vacía si todo es válido ---

export function validateSetRules(rules: SetRules): string[] {
  const errors: string[] = [];
  if (!isPositiveInteger(rules.targetPoints)) {
    errors.push('El objetivo de puntos debe ser un número entero mayor o igual que 1.');
  }
  if (!isPositiveInteger(rules.minLead)) {
    errors.push('La diferencia mínima debe ser un número entero mayor o igual que 1.');
  }
  const { maxTimeouts } = rules;
  if (!Number.isInteger(maxTimeouts) || maxTimeouts < 0 || maxTimeouts > MAX_TIMEOUTS) {
    errors.push(`El máximo de tiempos muertos debe ser un número entero entre 0 y ${MAX_TIMEOUTS}.`);
  }
  return errors;
}

export function validateSetStart(start: SetStart): string[] {
  const errors = validateSetRules(start);
  if (!isValidScore(start.score)) {
    errors.push('El marcador inicial debe tener números enteros mayores o iguales que 0.');
  }
  const { timeouts, maxTimeouts } = start;
  if (!isValidScore(timeouts)) {
    errors.push('Los tiempos muertos ya pedidos deben ser números enteros mayores o iguales que 0.');
  } else if (Math.max(timeouts.A, timeouts.B) > maxTimeouts) {
    errors.push(`Los tiempos muertos ya pedidos no pueden superar el máximo del set (${maxTimeouts}).`);
  }
  if (errors.length === 0 && setWinner(start.score, start)) {
    errors.push(
      `Con un marcador inicial de ${start.score.A}-${start.score.B} el set ya estaría terminado.`,
    );
  }
  return errors;
}

/** Comprueba las reglas de todos los sets y que el estado inicial sea posible con ellas. */
export function validateInitialState(rules: MatchRules, initial: InitialState): string[] {
  const { bestOf } = rules;
  const { setNumber } = initial;

  if (rules.sets.length !== bestOf) return [`Deben indicarse las reglas de los ${bestOf} sets.`];
  const ruleErrors = rules.sets.flatMap((setRules, index) =>
    validateSetRules(setRules).map((error) => `Set ${index + 1}: ${error}`),
  );
  if (ruleErrors.length > 0) return ruleErrors;

  if (!isPositiveInteger(setNumber) || setNumber > bestOf) {
    return [`El número de set debe estar entre 1 y ${bestOf}.`];
  }
  return [
    ...validatePreviousSets(rules, initial),
    ...validateSetStart(proposeSet({ rules, initialState: initial }, setNumber)),
  ];
}

function validatePreviousSets(
  rules: MatchRules,
  { setNumber, previousSets }: InitialState,
): string[] {
  if (previousSets.kind === 'won') {
    if (!isValidScore(previousSets.won)) {
      return ['Los sets ganados deben ser números enteros mayores o iguales que 0.'];
    }
  } else {
    const errors = previousSets.results.flatMap((score, index) => {
      const setRules = rules.sets[index];
      // Los sets de más los detecta la suma de abajo.
      if (!setRules || (isValidScore(score) && setWinner(score, setRules))) return [];
      return [`El resultado del set ${index + 1} (${score.A}-${score.B}) no es el de un set terminado.`];
    });
    if (errors.length > 0) return errors;
  }

  const won = previousSetsWon(previousSets, rules);
  const played =
    previousSets.kind === 'results' ? previousSets.results.length : won.A + won.B;
  if (played !== setNumber - 1) {
    return [
      `Para empezar en el set ${setNumber}, los sets anteriores deben sumar ${setNumber - 1}, no ${played}.`,
    ];
  }
  if (matchWinner(won, rules.bestOf)) {
    return [
      `Con ${won.A}-${won.B} en sets, un partido al mejor de ${rules.bestOf} ya estaría terminado.`,
    ];
  }
  return [];
}

function addOne(score: Score, team: TeamId): Score {
  return { ...score, [team]: score[team] + 1 };
}

function isPositiveInteger(value: number): boolean {
  return Number.isInteger(value) && value >= 1;
}

export function isValidScore(score: Score): boolean {
  return [score.A, score.B].every((value) => Number.isInteger(value) && value >= 0);
}
