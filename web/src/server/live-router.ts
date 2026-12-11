// Las mismas rutas que `api/` en Vercel, en una sola función: para las pruebas y para `npm run dev`.
import { preflight, type LiveApi } from './live-api';

const ROUTES: readonly {
  readonly method: string;
  readonly pattern: RegExp;
  readonly handle: (api: LiveApi, request: Request, param: string) => Promise<Response> | Response;
}[] = [
  { method: 'POST', pattern: /^\/api\/matches\/?$/, handle: (api, request) => api.createMatch(request) },
  { method: 'PUT', pattern: /^\/api\/matches\/([^/]+)\/?$/, handle: (api, r, id) => api.sendMatch(r, id) },
  {
    method: 'DELETE',
    pattern: /^\/api\/matches\/([^/]+)\/?$/,
    handle: (api, request, id) => api.deleteMatch(request, id),
  },
  {
    method: 'POST',
    pattern: /^\/api\/matches\/([^/]+)\/control\/?$/,
    handle: (api, request, id) => api.takeControl(request, id),
  },
  { method: 'GET', pattern: /^\/api\/live\/([^/]+)\/?$/, handle: (api, r, code) => api.readSummary(r, code) },
  { method: 'GET', pattern: /^\/api\/log\/([^/]+)\/?$/, handle: (api, r, code) => api.readLog(r, code) },
  { method: 'OPTIONS', pattern: /^\/api\/(?:live|log)\/[^/]+\/?$/, handle: () => preflight() },
];

/** La respuesta de la ruta que corresponda; 404 si no hay ninguna. */
export async function routeLiveApi(api: LiveApi, request: Request): Promise<Response> {
  const path = new URL(request.url).pathname;
  for (const { method, pattern, handle } of ROUTES) {
    const match = pattern.exec(path);
    if (match && request.method === method) {
      return handle(api, request, decodeURIComponent(match[1] ?? ''));
    }
  }
  return new Response(JSON.stringify({ error: 'not_found' }), { status: 404 });
}
