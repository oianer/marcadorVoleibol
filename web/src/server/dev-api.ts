// `npm run dev` no tiene las funciones de Vercel: `vite.config.ts` sirve `/api/` con este middleware,
// que usa el mismo código y una base de datos en memoria que se vacía al parar el servidor.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { liveApi } from './live-api';
import { routeLiveApi } from './live-router';
import { Clock, MemoryLimits, MemoryStore } from './memory-store.testing';

export function devLiveApi() {
  const clock = new Clock();
  const api = liveApi({ store: new MemoryStore(clock), limits: new MemoryLimits(clock) });
  return (incoming: IncomingMessage, outgoing: ServerResponse, next: (error?: unknown) => void) => {
    if (!incoming.url?.startsWith('/api/')) return next();
    handle(incoming, outgoing).catch(next);
  };

  async function handle(incoming: IncomingMessage, outgoing: ServerResponse): Promise<void> {
    // El reloj de la base de datos simulada sigue la hora real, para que caduquen los límites.
    clock.ms = Date.now();
    const chunks: Buffer[] = [];
    for await (const chunk of incoming) chunks.push(chunk as Buffer);
    const headers = new Headers();
    for (const [name, value] of Object.entries(incoming.headers)) {
      if (typeof value === 'string') headers.set(name, value);
    }
    const method = incoming.method ?? 'GET';
    const request = new Request(`http://localhost${incoming.url}`, {
      method,
      headers,
      ...(method === 'GET' || method === 'HEAD' ? {} : { body: Buffer.concat(chunks) }),
    });
    const response = await routeLiveApi(api, request);
    outgoing.statusCode = response.status;
    response.headers.forEach((value, name) => outgoing.setHeader(name, value));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  }
}
