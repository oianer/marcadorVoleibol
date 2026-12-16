// Patrocinadores de ejemplo para las pruebas.
import type { TeamLogo } from './project';
import type { Sponsor } from './sponsor';

/** Un PNG mínimo: la firma y la cabecera con sus medidas, lo que mira la validación. */
export function fakePng(width = 40, height = 20): TeamLogo {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return { png: bytes, width, height };
}

export function sampleSponsor(name: string, overrides: Partial<Sponsor> = {}): Sponsor {
  return {
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name,
    slogan: '',
    logo: fakePng(),
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}
