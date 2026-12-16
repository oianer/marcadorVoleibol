import { describe, expect, it } from 'vitest';
import {
  checkSponsorText,
  isSponsorId,
  missingFromLibrary,
  newerInLibrary,
  projectsUsing,
  sameSponsorName,
  sortSponsors,
  SPONSOR_SLOGAN_MAX,
  updateFromLibrary,
} from './sponsor';
import { createProject } from './create-project';
import { fakePng, sampleSponsor } from './sponsor.testing';

describe('nombre y lema de un patrocinador', () => {
  it('recorta los espacios', () => {
    expect(checkSponsorText('  Panadería Goxua ', ' Pan de siempre ')).toEqual({
      ok: true,
      name: 'Panadería Goxua',
      slogan: 'Pan de siempre',
    });
  });

  it('el lema es opcional', () => {
    expect(checkSponsorText('Goxua', '')).toEqual({ ok: true, name: 'Goxua', slogan: '' });
  });

  it('rechaza un nombre vacío o de solo espacios', () => {
    for (const name of ['', '   ']) {
      expect(checkSponsorText(name, '')).toEqual({ ok: false, error: expect.stringContaining('nombre') });
    }
  });

  it('el lema admite 80 caracteres y no 81', () => {
    expect(checkSponsorText('Goxua', 'a'.repeat(SPONSOR_SLOGAN_MAX)).ok).toBe(true);
    expect(checkSponsorText('Goxua', 'a'.repeat(SPONSOR_SLOGAN_MAX + 1))).toEqual({
      ok: false,
      error: expect.stringContaining('80'),
    });
  });
});

describe('nombres repetidos', () => {
  it('no distingue mayúsculas, acentos ni espacios sobrantes', () => {
    expect(sameSponsorName('Panadería  Goxua', ' panaderia goxua ')).toBe(true);
    expect(sameSponsorName('Goxua', 'Goxua Bar')).toBe(false);
  });
});

describe('identificadores', () => {
  it('solo minúsculas, cifras y guiones', () => {
    expect(isSponsorId('3f2a-9c')).toBe(true);
    for (const id of ['', '../x', 'A', 'a/b', 'a b', 5, null]) expect(isSponsorId(id)).toBe(false);
  });
});

describe('proyectos que usan un patrocinador', () => {
  it('cuenta los que tienen una copia y no los que no tienen ninguna', () => {
    const [a, b] = [sampleSponsor('a'), sampleSponsor('b')];
    const projects = [{ sponsors: [a, b] }, { sponsors: [b] }, {}];
    expect(projectsUsing('b', projects)).toBe(2);
    expect(projectsUsing('a', projects)).toBe(1);
    expect(projectsUsing('z', projects)).toBe(0);
  });
});

describe('proyecto y biblioteca', () => {
  const [a, b, c] = [sampleSponsor('a'), sampleSponsor('b'), sampleSponsor('c')];
  const project = { ...createProject({ name: 'Final' }), sponsors: [a, b] };
  const changed = { ...a, slogan: 'Otro', logo: fakePng(8, 8), updatedAt: '2026-12-16T10:00:00.000Z' };

  it('faltan los que no están en ella', () => {
    expect(missingFromLibrary(project, [b, c])).toEqual([a]);
    expect(missingFromLibrary(createProject({ name: 'Sin' }), [a])).toEqual([]);
  });

  it('un logo nuevo en la biblioteca se ofrece, y el proyecto no cambia hasta actualizarlo', () => {
    expect(newerInLibrary(project, [changed, b])).toEqual([changed]);
    expect(project.sponsors).toEqual([a, b]);
    expect(updateFromLibrary(project, [changed, b]).sponsors).toEqual([changed, b]);
  });

  it('sin nada más reciente, el proyecto es el mismo', () => {
    expect(updateFromLibrary(project, [a, b, c])).toBe(project);
    expect(updateFromLibrary(project, [{ ...changed, updatedAt: '2026-11-01T10:00:00.000Z' }])).toBe(project);
    expect(updateFromLibrary(project, [])).toBe(project);
  });
});

describe('orden de la biblioteca', () => {
  it('por nombre, sin distinguir mayúsculas ni acentos', () => {
    const names = sortSponsors(['zapatería', 'Álvaro', 'bar'].map((name) => sampleSponsor(name))).map(
      (sponsor) => sponsor.name,
    );
    expect(names).toEqual(['Álvaro', 'bar', 'zapatería']);
  });
});
