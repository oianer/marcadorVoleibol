// La decodificación necesita un navegador; aquí se sustituye por un doble.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TeamLogo } from '../domain/project';
import { COVER_IMAGE_MAX_SIDE, LOGO_MAX_SIDE, MAX_LOGO_BYTES } from '../domain/team-logo';
import { loadCoverImage, loadLogo, type Rasterize } from './logo-loader';

const LOGO: TeamLogo = { png: new Uint8Array([1, 2, 3]), width: 1024, height: 1024 };
const PIXELS = { width: 1, height: 1, data: new Uint8ClampedArray([255, 0, 0, 255]) };
const rasterizer = () => vi.fn<Rasterize>(async () => ({ logo: LOGO, pixels: PIXELS }));

afterEach(() => vi.restoreAllMocks());

describe('carga de escudos', () => {
  it('rechaza un texto renombrado como .png, sin llegar a decodificarlo', async () => {
    const rasterize = rasterizer();
    const fake = new File(['esto no es una imagen'], 'escudo.png', { type: 'image/png' });

    const result = await loadLogo(fake, rasterize);

    expect(result).toEqual({ ok: false, error: expect.stringContaining('no es una imagen') });
    expect(rasterize).not.toHaveBeenCalled();
  });

  it('rechaza lo que pasa de 10 MB', async () => {
    const rasterize = rasterizer();

    const result = await loadLogo(new Blob([new Uint8Array(MAX_LOGO_BYTES + 1)]), rasterize);

    expect(result).toEqual({ ok: false, error: expect.stringContaining('10 MB') });
    expect(rasterize).not.toHaveBeenCalled();
  });

  it('rechaza una imagen dañada', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const header = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    const result = await loadLogo(new Blob([header]), () => Promise.reject(new Error('dañada')));

    expect(result).toEqual({ ok: false, error: expect.stringContaining('dañada') });
  });

  it('de un SVG con script solo conserva el PNG', async () => {
    const rasterize = rasterizer();
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';

    const result = await loadLogo(new File([svg], 'escudo.png'), rasterize);

    // Se decodifica como imagen SVG, y lo guardado es únicamente lo que sale del dibujo.
    expect(rasterize.mock.calls[0]![0].type).toBe('image/svg+xml');
    expect(result).toEqual({ ok: true, logo: LOGO, pixels: PIXELS });
  });
});

describe('carga de imágenes de la portada', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  it('con la misma validación que los escudos, pero hasta 1920', async () => {
    const rasterize = rasterizer();

    const result = await loadCoverImage(new Blob([png]), rasterize);

    expect(rasterize.mock.calls[0]![1]).toBe(COVER_IMAGE_MAX_SIDE);
    expect(result).toEqual({ ok: true, image: LOGO });
    await loadLogo(new Blob([png]), rasterize);
    expect(rasterize.mock.calls[1]![1]).toBe(LOGO_MAX_SIDE);
  });

  it('de un SVG con script solo conserva el PNG', async () => {
    const rasterize = rasterizer();
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';

    const result = await loadCoverImage(new File([svg], 'cartel.svg'), rasterize);

    expect(rasterize.mock.calls[0]![0].type).toBe('image/svg+xml');
    expect(result).toEqual({ ok: true, image: LOGO });
  });

  it.each([
    ['un archivo que no es una imagen', new Blob(['hola']), 'no es una imagen PNG, JPEG, WebP o SVG'],
    ['más de 10 MB', new Blob([new Uint8Array(MAX_LOGO_BYTES + 1)]), '10 MB'],
  ])('rechaza %s y explica el motivo', async (_, file, reason) => {
    const rasterize = rasterizer();
    expect(await loadCoverImage(file, rasterize)).toEqual({ ok: false, error: expect.stringContaining(reason) });
    expect(rasterize).not.toHaveBeenCalled();
  });
});
