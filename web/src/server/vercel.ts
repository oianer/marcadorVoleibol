// Funciones de Vercel. Se empaquetan en `api/_lib/server.mjs` (`npm run build:api`) y cada fichero
// de `api/` reexporta la suya. Las credenciales de Upstash las pone la integración del Marketplace.
import { Redis } from '@upstash/redis';
import { liveApi, preflight, type LiveApi } from './live-api';
import { upstashLimits } from './rate-limits';
import { redisStore } from './redis-store';

let api: LiveApi | undefined;

function liveApiFromEnv(): LiveApi {
  if (api) return api;
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error('Faltan KV_REST_API_URL y KV_REST_API_TOKEN.');
  api = liveApi({
    // El almacén compara los valores guardados tal cual; los límites esperan la conversión por defecto.
    store: redisStore(new Redis({ url, token, automaticDeserialization: false })),
    limits: upstashLimits(new Redis({ url, token })),
  });
  return api;
}

/** Un fallo inesperado (sin base de datos, cuota agotada) no deja la petición colgada. */
function route(handle: (api: LiveApi, request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    try {
      return await handle(liveApiFromEnv(), request);
    } catch (error) {
      console.error(error);
      return new Response(JSON.stringify({ error: 'unavailable' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
  };
}

/** Segmento variable de la ruta, que Vercel toma del nombre del fichero (`[id]`, `[code]`). */
function param(request: Request, pattern: RegExp): string {
  return decodeURIComponent(pattern.exec(new URL(request.url).pathname)?.[1] ?? '');
}

export const createMatch = route((api, request) => api.createMatch(request));
export const sendMatch = route((api, request) =>
  api.sendMatch(request, param(request, /^\/api\/matches\/([^/]+)\/?$/)),
);
export const deleteMatch = route((api, request) =>
  api.deleteMatch(request, param(request, /^\/api\/matches\/([^/]+)\/?$/)),
);
export const takeControl = route((api, request) =>
  api.takeControl(request, param(request, /^\/api\/matches\/([^/]+)\/control\/?$/)),
);
export const readSummary = route((api, request) =>
  api.readSummary(request, param(request, /^\/api\/live\/([^/]+)\/?$/)),
);
export const readLog = route((api, request) =>
  api.readLog(request, param(request, /^\/api\/log\/([^/]+)\/?$/)),
);
export { preflight };
