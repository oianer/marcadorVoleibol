// Partido que se anota en directo desde el móvil (L2): un registro de eventos, no un proyecto.
// El marcador se calcula con las mismas reglas que el proyecto. Funciones puras: cada cambio
// devuelve un registro nuevo con la revisión siguiente, o el mismo si no tiene efecto.
import { defaultSetRules } from './create-project';
import { createEvent, type NewEvent } from './event-list';
import { currentState, type MatchLog, type MatchState } from './match-state';
import type {
  BestOf,
  Color,
  MatchEvent,
  PerTeam,
  TeamId,
  Timestamp,
} from './project';
import { hasTimeoutsLeft, proposeSet, type SetResult } from './volleyball-rules';

export interface LiveTeam {
  readonly name: string;
  readonly color: Color;
}

export interface LiveMatch {
  readonly id: string;
  readonly createdAt: Timestamp;
  /** Hora del último cambio. */
  readonly updatedAt: Timestamp;
  readonly teams: PerTeam<LiveTeam>;
  readonly bestOf: BestOf;
  /** Quién saca en el set 1. */
  readonly firstServe: TeamId;
  /** Con `videoTimeMs: null` y la hora real del toque en `recordedAt`. */
  readonly events: readonly MatchEvent[];
  /** Sube con cada cambio; el servidor solo acepta revisiones mayores que la suya (L3). */
  readonly revision: number;
  /** Lo último que ha confirmado la nube; `null` si no se ha enviado nada. */
  readonly sent: SentState | null;
}

export interface SentState {
  readonly revision: number;
  readonly eventIds: readonly string[];
}

export interface NewLiveMatch {
  readonly teams: PerTeam<LiveTeam>;
  readonly bestOf: BestOf;
  readonly firstServe: TeamId;
}

/** En qué punto está el partido. */
export type LivePhase =
  /** Se pueden sumar puntos. */
  | 'playing'
  /** Un equipo ha ganado el set: se ofrece cerrarlo. */
  | 'set_won'
  /** Set cerrado: falta elegir quién saca en el siguiente. */
  | 'between_sets'
  | 'finished';

export interface LiveView {
  readonly phase: LivePhase;
  readonly state: MatchState;
  /** Sets terminados, en orden, incluido el actual si está cerrado. */
  readonly results: readonly SetResult[];
  /** Número del siguiente set, si se puede empezar. */
  readonly nextSet: number | null;
  readonly canUndo: boolean;
}

/** Lo que falta para poder empezar; lista vacía si se puede. */
export function validateNewLiveMatch({ teams }: NewLiveMatch): string[] {
  const label: PerTeam<string> = { A: 'local', B: 'visitante' };
  return (['A', 'B'] as const)
    .filter((team) => !teams[team].name.trim())
    .map((team) => `Falta el nombre del equipo ${label[team]}.`);
}

/** Empieza el set 1 con 0-0 y las reglas por defecto. Lanza un error si falta algún dato. */
export function createLiveMatch(input: NewLiveMatch, now = new Date()): LiveMatch {
  const errors = validateNewLiveMatch(input);
  if (errors.length > 0) throw new Error(errors.join(' '));
  const timestamp = now.toISOString();
  const trim = (team: LiveTeam): LiveTeam => ({ ...team, name: team.name.trim() });
  const match: LiveMatch = {
    id: crypto.randomUUID(),
    createdAt: timestamp,
    updatedAt: timestamp,
    teams: { A: trim(input.teams.A), B: trim(input.teams.B) },
    bestOf: input.bestOf,
    firstServe: input.firstServe,
    events: [],
    revision: 0,
    sent: null,
  };
  return addEvent(match, setStartEvent(match, 1, input.firstServe), now);
}

/** Reglas, estado inicial y eventos, para calcular el marcador con el dominio. */
export function liveLog(match: LiveMatch): MatchLog {
  return {
    rules: { bestOf: match.bestOf, sets: defaultSetRules(match.bestOf) },
    initialState: {
      setNumber: 1,
      previousSets: { kind: 'results', results: [] },
      score: { A: 0, B: 0 },
      serving: match.firstServe,
      timeouts: { A: 0, B: 0 },
    },
    events: match.events,
  };
}

export function viewLiveMatch(match: LiveMatch): LiveView {
  const state = currentState(liveLog(match));
  const { set, closed, setWinner, matchWinner } = state;
  const phase: LivePhase = state.inPlay
    ? 'playing'
    : !closed
      ? 'set_won'
      : matchWinner
        ? 'finished'
        : 'between_sets';
  const current = set && closed && setWinner ? [{ score: set.score, winner: setWinner }] : [];
  return {
    phase,
    state,
    results: [...state.resultsBefore, ...current],
    nextSet: phase === 'between_sets' ? state.setsWon.A + state.setsWon.B + 1 : null,
    canUndo: match.events.length > 1,
  };
}

/** Suma un punto con la hora del toque; el saque pasa a quien anota. */
export function scorePoint(match: LiveMatch, team: TeamId, now = new Date()): LiveMatch {
  if (viewLiveMatch(match).phase !== 'playing') return match;
  return addEvent(match, { type: 'point', team, videoTimeMs: null, payload: {} }, now);
}

/** Corrige quién saca; los puntos siguientes parten de ahí. */
export function correctServe(match: LiveMatch, team: TeamId, now = new Date()): LiveMatch {
  const { phase, state } = viewLiveMatch(match);
  if (phase !== 'playing' || state.set?.serving === team) return match;
  return addEvent(match, { type: 'serve_change', team, videoTimeMs: null, payload: {} }, now);
}

/** El equipo ya ha pedido todos los del set: hay que avisar y pedir confirmación. */
export function timeoutNeedsConfirmation(match: LiveMatch, team: TeamId): boolean {
  const { set } = viewLiveMatch(match).state;
  return set !== null && !hasTimeoutsLeft(set, team);
}

/**
 * Registra un tiempo muerto. Si supera los permitidos, hay que haberlo confirmado antes
 * (`timeoutNeedsConfirmation`); queda registrado, pero no cuenta en el marcador.
 */
export function addTimeout(match: LiveMatch, team: TeamId, now = new Date()): LiveMatch {
  if (viewLiveMatch(match).phase !== 'playing') return match;
  return addEvent(match, { type: 'timeout', team, videoTimeMs: null, payload: {} }, now);
}

/** Cierra el set ganado; solo se llama tras confirmarlo. */
export function closeSet(match: LiveMatch, now = new Date()): LiveMatch {
  if (viewLiveMatch(match).phase !== 'set_won') return match;
  return addEvent(match, { type: 'set_end', videoTimeMs: null, payload: {} }, now);
}

/** Empieza el siguiente set con 0-0 y el saque elegido. */
export function startNextSet(match: LiveMatch, serving: TeamId, now = new Date()): LiveMatch {
  const { nextSet } = viewLiveMatch(match);
  if (nextSet === null) return match;
  return addEvent(match, setStartEvent(match, nextSet, serving), now);
}

/** Quita el último evento. El inicio del set 1 no se deshace. */
export function undoLast(match: LiveMatch, now = new Date()): LiveMatch {
  if (!viewLiveMatch(match).canUndo) return match;
  return changed(match, match.events.slice(0, -1), now);
}

/** Anota lo que ha confirmado la nube: la versión enviada, que puede ser anterior a la actual. */
export function markSent(match: LiveMatch, sent: Pick<LiveMatch, 'revision' | 'events'>): LiveMatch {
  if (match.sent && match.sent.revision >= sent.revision) return match;
  return { ...match, sent: { revision: sent.revision, eventIds: sent.events.map((e) => e.id) } };
}

/** Eventos registrados o deshechos desde el último envío confirmado. */
export function unsentChanges({ events, sent }: LiveMatch): number {
  const sentIds = new Set(sent?.eventIds);
  const currentIds = new Set(events.map((event) => event.id));
  const added = events.filter((event) => !sentIds.has(event.id)).length;
  const removed = [...sentIds].filter((id) => !currentIds.has(id)).length;
  return added + removed;
}

function setStartEvent(match: LiveMatch, setNumber: number, serving: TeamId): NewEvent {
  const payload = { ...proposeSet(liveLog(match), setNumber), serving };
  return { type: 'set_start', videoTimeMs: null, payload };
}

function addEvent(match: LiveMatch, event: NewEvent, now: Date): LiveMatch {
  return changed(match, [...match.events, createEvent(event, now)], now);
}

function changed(match: LiveMatch, events: readonly MatchEvent[], now: Date): LiveMatch {
  return { ...match, events, revision: match.revision + 1, updatedAt: now.toISOString() };
}
