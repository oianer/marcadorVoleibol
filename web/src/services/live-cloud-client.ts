// Peticiones a las funciones de `api/` del marcador en directo (L3, L4). Cada respuesta se reduce a lo
// que necesita quien anota: guardado, conflicto, rechazo definitivo o fallo pasajero que se reintenta.
import {
  EDIT_KEY_HEADER,
  toCloudMatch,
  type CloudMatchRecord,
  type CreateMatchRequest,
  type MatchConflict,
  type MatchSaved,
  type SendMatchRequest,
  type TakeControlRequest,
} from '../domain/live-cloud';
import type { LiveMatch } from '../domain/live-match';
import { isLiveSummary, type LiveSummary } from '../domain/live-summary';

export type SendResult =
  | ({ readonly kind: 'saved' } & MatchSaved)
  /** Anota otro dispositivo, o la nube tiene una revisión más reciente: se pierde el control. */
  | ({ readonly kind: 'conflict' } & MatchConflict)
  /** No se reintenta: el secreto no vale o el partido ya no existe (403), o los datos no valen (400). */
  | { readonly kind: 'rejected'; readonly reason: 'forbidden' | 'invalid' }
  /** Sin red, límite de consultas o servidor no disponible: se reintenta. */
  | { readonly kind: 'failed' };

export type ControlResult =
  | { readonly kind: 'taken'; readonly record: CloudMatchRecord }
  | { readonly kind: 'rejected'; readonly reason: 'forbidden' | 'invalid' }
  | { readonly kind: 'failed' };

/** Lo que ve quien sigue un partido (L5). */
export type SummaryResult =
  | { readonly kind: 'summary'; readonly summary: LiveSummary }
  /** El código no existe o el partido ha caducado (404). */
  | { readonly kind: 'missing' }
  /** No ha llegado respuesta: quien mira no tiene conexión. Se reintenta. */
  | { readonly kind: 'offline' }
  /** Límite de consultas o servidor no disponible. Se reintenta. */
  | { readonly kind: 'unavailable' };

export type Fetch = (input: string, init: RequestInit) => Promise<Response>;

export class LiveCloudClient {
  readonly #fetch: Fetch;
  readonly #base: string;

  /** `base` es la dirección de la web publicada; vacía, la misma desde la que se sirve la página. */
  constructor(fetch: Fetch = (input, init) => globalThis.fetch(input, init), base = '') {
    this.#fetch = fetch;
    this.#base = base;
  }

  /** Crea el partido en la nube; repetirlo con el mismo secreto devuelve el mismo código. */
  create(match: LiveMatch, deviceId: string): Promise<SendResult> {
    const body: CreateMatchRequest = { deviceId, match: { ...toCloudMatch(match), id: match.id } };
    return this.#save('POST', '/api/matches', match.cloud.editKey, body);
  }

  /** Envía el registro entero (L3). */
  send(match: LiveMatch, deviceId: string): Promise<SendResult> {
    const body: SendMatchRequest = { deviceId, match: toCloudMatch(match) };
    return this.#save('PUT', `/api/matches/${match.id}`, match.cloud.editKey, body);
  }

  /** El relevo: este dispositivo pasa a anotar y recibe lo último que tiene la nube. */
  async takeControl(id: string, editKey: string, deviceId: string): Promise<ControlResult> {
    const body: TakeControlRequest = { deviceId };
    const response = await this.#request('POST', `/api/matches/${id}/control`, editKey, body);
    if (!response) return { kind: 'failed' };
    if (response.ok) {
      const record = await readJson<CloudMatchRecord>(response);
      return record ? { kind: 'taken', record } : { kind: 'failed' };
    }
    return rejection(response.status) ?? { kind: 'failed' };
  }

  /** El resumen público de un partido por su código de lectura (L5). Sin credenciales. */
  async readSummary(code: string): Promise<SummaryResult> {
    let response: Response;
    try {
      response = await this.#fetch(`${this.#base}/api/live/${code}`, { method: 'GET', cache: 'no-store' });
    } catch {
      return { kind: 'offline' };
    }
    if (response.status === 404) return { kind: 'missing' };
    if (!response.ok) return { kind: 'unavailable' };
    const summary = await readJson<unknown>(response);
    return isLiveSummary(summary) ? { kind: 'summary', summary } : { kind: 'unavailable' };
  }

  async #save(method: string, path: string, editKey: string, body: unknown): Promise<SendResult> {
    const response = await this.#request(method, path, editKey, body);
    if (!response) return { kind: 'failed' };
    if (response.ok) {
      const saved = await readJson<MatchSaved>(response);
      return saved ? { kind: 'saved', code: saved.code, revision: saved.revision } : { kind: 'failed' };
    }
    if (response.status === 409) {
      const conflict = await readJson<MatchConflict>(response);
      if (conflict) return { kind: 'conflict', reason: conflict.reason, revision: conflict.revision };
      return { kind: 'failed' };
    }
    return rejection(response.status) ?? { kind: 'failed' };
  }

  /** La respuesta, o `null` si no ha llegado (sin red, corte a mitad). */
  async #request(method: string, path: string, editKey: string, body: unknown): Promise<Response | null> {
    try {
      return await this.#fetch(this.#base + path, {
        method,
        headers: { 'Content-Type': 'application/json', [EDIT_KEY_HEADER]: editKey },
        body: JSON.stringify(body),
        cache: 'no-store',
      });
    } catch {
      return null;
    }
  }
}

function rejection(status: number) {
  if (status === 403) return { kind: 'rejected', reason: 'forbidden' } as const;
  if (status === 400) return { kind: 'rejected', reason: 'invalid' } as const;
  return null;
}

/** El cuerpo, o `null` si se corta al leerlo o no es JSON. */
async function readJson<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}
