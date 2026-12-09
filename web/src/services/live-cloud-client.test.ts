import { describe, expect, it } from 'vitest';
import { LiveCloudClient } from './live-cloud-client';

const client = (respond: () => Response | Promise<Response>) =>
  new LiveCloudClient(async () => respond(), 'https://volleyscore.test');

describe('leer el resumen público', () => {
  it('un código que no existe o ha caducado', async () => {
    const result = await client(() => new Response('{"error":"not_found"}', { status: 404 })).readSummary('ABCDEF');
    expect(result).toEqual({ kind: 'missing' });
  });

  it('sin red', async () => {
    const result = await client(() => Promise.reject(new TypeError('Failed to fetch'))).readSummary('ABCDEF');
    expect(result).toEqual({ kind: 'offline' });
  });

  it.each([429, 500, 503])('el servidor responde %i: se reintenta', async (status) => {
    const result = await client(() => new Response('{}', { status })).readSummary('ABCDEF');
    expect(result).toEqual({ kind: 'unavailable' });
  });

  it('una respuesta que no es un resumen no se dibuja', async () => {
    expect(await client(() => new Response('<html>')).readSummary('ABCDEF')).toEqual({ kind: 'unavailable' });
    expect(await client(() => new Response('{"hola":1}')).readSummary('ABCDEF')).toEqual({ kind: 'unavailable' });
  });

  it('no envía credenciales ni cabeceras que obliguen a un preflight', async () => {
    let seen: { url: string; init: RequestInit } | undefined;
    await new LiveCloudClient(async (url, init) => {
      seen = { url, init };
      return new Response('{}', { status: 404 });
    }, 'https://volleyscore.test').readSummary('ABCDEF');
    expect(seen?.url).toBe('https://volleyscore.test/api/live/ABCDEF');
    expect(seen?.init.headers).toBeUndefined();
  });
});
