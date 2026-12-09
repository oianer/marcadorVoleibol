// Estado del partido a partir de la configuración inicial y los eventos (D6). Función pura.
import type { MatchEvent, Project, Score, TeamId } from './project';
import {
  addPoint,
  addSetResult,
  addTimeout,
  changeServe,
  hasTimeoutsLeft,
  isValidScore,
  matchWinner,
  nextSetNumber,
  previousSetResults,
  previousSetsWon,
  setWinner,
  startSet,
  validateSetStart,
  type SetResult,
  type SetState,
} from './volleyball-rules';

/** Lo que determina el marcador. */
export type MatchLog = Pick<Project, 'rules' | 'initialState' | 'events'>;

export interface MatchState {
  /** El set en juego o, si ha terminado, el último; `null` si no ha empezado ninguno. */
  readonly set: SetState | null;
  /** Un `set_end` ha cerrado el set: ya no se puede corregir su marcador. */
  readonly closed: boolean;
  /** Se pueden sumar puntos. */
  readonly inPlay: boolean;
  readonly setWinner: TeamId | null;
  /** Sets ganados antes del set actual. */
  readonly setsWonBefore: Score;
  /** Sets terminados antes del actual, en orden; sin los que solo se sabe quién ganó. */
  readonly resultsBefore: readonly SetResult[];
  /** Incluye el set actual si está ganado. */
  readonly setsWon: Score;
  readonly matchWinner: TeamId | null;
}

export type RuleIssueCode =
  | 'no_set'
  | 'set_finished'
  | 'no_timeouts_left'
  | 'set_end_without_winner'
  | 'invalid_correction'
  | 'invalid_set_start'
  | 'previous_set_unfinished'
  | 'unexpected_set_number'
  | 'match_finished';

export interface RuleIssue {
  readonly code: RuleIssueCode;
  readonly message: string;
}

/** Un evento y el estado en que deja el partido. */
export interface MatchStep {
  readonly event: MatchEvent;
  readonly state: MatchState;
  /** Incoherencias con las reglas. */
  readonly issues: readonly RuleIssue[];
}

/** Estado antes del primer evento. */
export function initialMatchState({ rules, initialState }: MatchLog): MatchState {
  const { previousSets } = initialState;
  const before = {
    setsWonBefore: previousSetsWon(previousSets, rules),
    resultsBefore: previousSetResults(previousSets, rules),
  };
  return buildState(rules.bestOf, before, null, false);
}

/** Un paso por evento, en el orden de la lista. */
export function replay(log: MatchLog): MatchStep[] {
  let state = initialMatchState(log);
  return log.events.map((event) => {
    const step = applyEvent(log, state, event);
    state = step.state;
    return step;
  });
}

export function currentState(log: MatchLog): MatchState {
  return replay(log).at(-1)?.state ?? initialMatchState(log);
}

function applyEvent(log: MatchLog, state: MatchState, event: MatchEvent): MatchStep {
  const { bestOf } = log.rules;
  const next = (set: SetState, closed = false): MatchStep => ({
    event,
    state: buildState(bestOf, state, set, closed),
    issues: [],
  });
  const ignored = (code: RuleIssueCode, message: string): MatchStep => ({
    event,
    state,
    issues: [{ code, message }],
  });

  if (event.type === 'set_start') return applySetStart(log, state, event);

  const { set } = state;
  if (!set) return ignored('no_set', 'No hay ningún set empezado; el evento no tiene efecto.');
  const finished = () =>
    ignored('set_finished', 'El set ya ha terminado; el evento no tiene efecto.');
  if (state.closed) return finished();

  switch (event.type) {
    case 'point':
      return state.inPlay ? next(addPoint(set, event.team)) : finished();
    case 'timeout':
      if (!state.inPlay) return finished();
      return hasTimeoutsLeft(set, event.team)
        ? next(addTimeout(set, event.team))
        : ignored(
            'no_timeouts_left',
            'Al equipo no le quedan tiempos muertos en este set; no tiene efecto.',
          );
    case 'serve_change':
      return state.inPlay ? next(changeServe(set, event.team)) : finished();
    case 'score_correction':
      return isValidScore(event.payload.score)
        ? next({ ...set, score: event.payload.score })
        : ignored('invalid_correction', 'El marcador corregido no es válido; no tiene efecto.');
    case 'set_end':
      return state.setWinner
        ? next(set, true)
        : ignored('set_end_without_winner', 'El set no está ganado; su final no tiene efecto.');
  }
}

function applySetStart(
  { rules }: MatchLog,
  state: MatchState,
  event: Extract<MatchEvent, { type: 'set_start' }>,
): MatchStep {
  if (state.matchWinner) {
    return {
      event,
      state: { ...state, closed: true, inPlay: false },
      issues: [{ code: 'match_finished', message: 'El partido ya ha terminado; el set no empieza.' }],
    };
  }

  // Empieza aunque el anterior no haya terminado: si no, sus puntos se sumarían a aquel.
  const start = event.payload;
  const expected = nextSetNumber(state.setsWon, rules.bestOf);
  const issues: RuleIssue[] = validateSetStart(start).map((message) => ({
    code: 'invalid_set_start',
    message,
  }));
  if (state.inPlay) {
    issues.push({
      code: 'previous_set_unfinished',
      message: 'El set anterior no está ganado y no cuenta para ningún equipo.',
    });
  } else if (start.setNumber !== expected) {
    issues.push({
      code: 'unexpected_set_number',
      message: `Es el set ${start.setNumber}, pero por los sets ganados debería ser el ${expected}.`,
    });
  }
  const { set, setWinner: winner, setsWon, resultsBefore } = state;
  const before = {
    setsWonBefore: setsWon,
    resultsBefore: set && winner ? [...resultsBefore, { score: set.score, winner }] : resultsBefore,
  };
  return { event, state: buildState(rules.bestOf, before, startSet(start), false), issues };
}

function buildState(
  bestOf: Project['rules']['bestOf'],
  { setsWonBefore, resultsBefore }: Pick<MatchState, 'setsWonBefore' | 'resultsBefore'>,
  set: SetState | null,
  closed: boolean,
): MatchState {
  const winner = set && setWinner(set.score, set.rules);
  const setsWon = set ? addSetResult(setsWonBefore, set.score, set.rules) : setsWonBefore;
  return {
    set,
    closed,
    inPlay: set !== null && !closed && !winner,
    setWinner: winner,
    setsWonBefore,
    resultsBefore,
    setsWon,
    matchWinner: matchWinner(setsWon, bestOf),
  };
}
