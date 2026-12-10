// Partido que se anota en directo desde el móvil (L2): un registro de eventos, no un proyecto.
// El marcador se calcula con las mismas reglas que el proyecto. Funciones puras: cada cambio
// devuelve un registro nuevo con la revisión siguiente, o el mismo si no tiene efecto.
import { defaultSetRules } from './create-project';
import { createEvent, type NewEvent } from './event-list';
import { newEditKey, type CloudMatchRecord } from './live-cloud';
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
  /** Credenciales y control en la nube; solo le importan a este dispositivo. */
  readonly cloud: CloudLink;
}

export interface CloudLink {
  /** Secreto del enlace de edición (L4). Sale del dispositivo solo en el enlace y en la cabecera. */
  readonly editKey: string;
  /** Código de lectura; `null` hasta que la nube ha creado el partido. */
  readonly code: string | null;
  /** Otro dispositivo ha tomado el control: desde aquí ya no se anota. `null` si se anota aquí. */
  readonly lost: LostControl | null;
}

export interface LostControl {
  /** Eventos registrados o deshechos aquí que no llegaron a la nube y se han descartado. */
  readonly discarded: number;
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
    cloud: newCloudLink(),
  };
  return addEvent(match, setStartEvent(match, 1, input.firstServe), now);
}

/** Lo que hace falta para calcular el marcador. */
export type ScoredMatch = Pick<LiveMatch, 'bestOf' | 'firstServe' | 'events'>;

/** Reglas, estado inicial y eventos, para calcular el marcador con el dominio. */
export function liveLog(match: ScoredMatch): MatchLog {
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

export function viewLiveMatch(match: ScoredMatch): LiveView {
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

/**
 * Suma un punto con la hora del toque; el saque pasa a quien anota. Entre sets, el primer punto
 * empieza además el set siguiente.
 */
export function scorePoint(match: LiveMatch, team: TeamId, now = new Date()): LiveMatch {
  if (viewLiveMatch(match).phase === 'between_sets') {
    return scorePoint(startNextSet(match, alternateServe(match), now), team, now);
  }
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

/**
 * Quita el último evento. El inicio del set 1 no se deshace. El primer punto de un set que empezó
 * él mismo (misma hora que su inicio) se lleva también ese inicio: fue un solo toque.
 */
export function undoLast(match: LiveMatch, now = new Date()): LiveMatch {
  if (!viewLiveMatch(match).canUndo) return match;
  const { events } = match;
  const last = events.at(-1)!;
  const previous = events.at(-2)!;
  const startedSet =
    events.length > 2 &&
    last.type === 'point' &&
    previous.type === 'set_start' &&
    previous.recordedAt === last.recordedAt;
  return changed(match, events.slice(0, startedSet ? -2 : -1), now);
}

/** Cuenta atrás informativa: no se guarda, sale de la hora del evento que la arranca. */
export interface Countdown {
  readonly eventId: string;
  readonly durationMs: number;
  /** Hora, en milisegundos, a la que llega a cero. */
  readonly endsAt: number;
}

export const TIMEOUT_MS = 30_000;
export const SET_BREAK_MS = 180_000;

/** El último tiempo muerto, mientras no se haya reanudado el juego. */
export function timeoutCountdown({ events }: ScoredMatch): (Countdown & { team: TeamId }) | null {
  const event = [...events].reverse().find(({ type }) => ['timeout', 'point', 'set_end'].includes(type));
  if (event?.type !== 'timeout') return null;
  return { ...countdown(event, TIMEOUT_MS), team: event.team };
}

/** El descanso tras cerrar un set, hasta que empieza el siguiente. No lo hay al acabar el partido. */
export function setBreakCountdown(match: ScoredMatch): Countdown | null {
  const last = match.events.at(-1);
  if (last?.type !== 'set_end' || viewLiveMatch(match).phase !== 'between_sets') return null;
  return countdown(last, SET_BREAK_MS);
}

/** `mm:ss` de lo que queda, redondeando hacia arriba: empieza en 00:30 y acaba en 00:00. */
export function formatCountdown(remainingMs: number): string {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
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

/** Credenciales de un partido que aún no está en la nube. */
export function newCloudLink(): CloudLink {
  return { editKey: newEditKey(), code: null, lost: null };
}

/** Lo que falta por enviar a la nube. */
export function hasUnsentChanges({ revision, sent }: LiveMatch): boolean {
  return sent === null || sent.revision < revision;
}

/** Guarda el código de lectura que ha dado la nube. */
export function withReadCode(match: LiveMatch, code: string): LiveMatch {
  if (match.cloud.code === code) return match;
  return { ...match, cloud: { ...match.cloud, code } };
}

/**
 * Otro dispositivo anota: este pasa a solo lectura y descarta los eventos que no ha enviado, para
 * no mostrar un marcador que no existe en la nube. Lo deshecho tras el último envío no se recupera.
 */
export function loseControl(match: LiveMatch): LiveMatch {
  if (match.cloud.lost) return match;
  const sentIds = new Set(match.sent?.eventIds);
  return {
    ...match,
    events: match.events.filter((event, index) => index === 0 || sentIds.has(event.id)),
    cloud: { ...match.cloud, lost: { discarded: unsentChanges(match) } },
  };
}

/**
 * El partido tal como lo tiene la nube, al tomar el control con el enlace de edición: se sigue
 * anotando desde ahí, y lo que había en este dispositivo se sustituye.
 */
export function fromCloudRecord(id: string, editKey: string, { code, match }: CloudMatchRecord): LiveMatch {
  return {
    ...match,
    id,
    sent: { revision: match.revision, eventIds: match.events.map((event) => event.id) },
    cloud: { editKey, code, lost: null },
  };
}

function setStartEvent(match: LiveMatch, setNumber: number, serving: TeamId): NewEvent {
  const payload = { ...proposeSet(liveLog(match), setNumber), serving };
  return { type: 'set_start', videoTimeMs: null, payload };
}

function countdown(event: MatchEvent, durationMs: number): Countdown {
  return { eventId: event.id, durationMs, endsAt: Date.parse(event.recordedAt) + durationMs };
}

/** El saque que toca por turno si nadie lo elige: el contrario al del set anterior. */
function alternateServe({ events, firstServe }: LiveMatch): TeamId {
  const start = [...events].reverse().find((event) => event.type === 'set_start');
  const previous = start?.type === 'set_start' ? start.payload.serving : firstServe;
  return previous === 'A' ? 'B' : 'A';
}

function addEvent(match: LiveMatch, event: NewEvent, now: Date): LiveMatch {
  return changed(match, [...match.events, createEvent(event, now)], now);
}

function changed(match: LiveMatch, events: readonly MatchEvent[], now: Date): LiveMatch {
  return { ...match, events, revision: match.revision + 1, updatedAt: now.toISOString() };
}
