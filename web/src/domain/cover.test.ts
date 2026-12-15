import { describe, expect, it } from 'vitest';
import {
  applyTemplate,
  clampBox,
  COVER_TEMPLATES,
  elementText,
  hasContent,
  materializeCover,
  pruneCoverImages,
  removeCoverElement,
  setCoverBackground,
  templateElements,
  toDesignUnits,
} from './cover';
import { presentationSample } from './presentation.testing';
import { COVER_DATA_KINDS, type CoverDesign, type CoverElement, type TeamLogo } from './project';

const data = presentationSample();
const image: TeamLogo = { png: new Uint8Array([1]), width: 1, height: 1 };
const added = (id: string, extra: Partial<CoverElement> = {}): CoverElement => ({
  id,
  kind: 'text',
  visible: true,
  box: { x: 10, y: 10, width: 20, height: 10 },
  style: {},
  text: id,
  ...extra,
});
const byKind = (elements: readonly CoverElement[], kind: CoverElement['kind']) =>
  elements.find((element) => element.kind === kind)!;

describe('plantillas', () => {
  it.each(COVER_TEMPLATES)('%s: cada dato una vez, visible y entero dentro de la portada', (template) => {
    const elements = templateElements(template, data);
    const kinds = elements.map(({ kind }) => kind);
    expect(new Set(kinds).size).toBe(kinds.length);
    for (const kind of COVER_DATA_KINDS.filter((kind) => kind !== 'band')) expect(kinds).toContain(kind);
    for (const { id, kind, visible, box } of elements) {
      expect(id).toBe(kind);
      expect(visible).toBe(true);
      expect(clampBox(box)).toEqual(box);
    }
  });

  it('cara a cara: un equipo a cada lado', () => {
    const elements = templateElements('versus', data);
    const center = (kind: CoverElement['kind']) => {
      const { x, width } = byKind(elements, kind).box;
      return x + width / 2;
    };
    expect(center('logo-A')).toBeLessThan(40);
    expect(center('team-A')).toBeLessThan(40);
    expect(center('logo-B')).toBeGreaterThan(60);
    expect(center('team-B')).toBeGreaterThan(60);
    expect(center('versus')).toBeCloseTo(50);
  });

  it('franja inferior: todo en el tercio de abajo y la franja detrás', () => {
    const elements = templateElements('lower-third', data);
    expect(elements[0]!.kind).toBe('band');
    for (const { kind, box } of elements.filter(({ kind }) => kind !== 'note')) {
      expect(box.y, kind).toBeGreaterThan(60);
    }
  });

  it('la clásica sin un dato lo deja fuera y recoloca el resto', () => {
    const full = templateElements('classic', data);
    const noVenue = { ...data, match: { ...data.match, venue: '' } };
    const without = templateElements('classic', noVenue);
    // Las filas de encima bajan media fila y las de debajo suben media.
    expect(byKind(without, 'name').box.y).toBeGreaterThan(byKind(full, 'name').box.y);
    expect(byKind(without, 'note').box.y).toBeLessThan(byKind(full, 'note').box.y);
    // El lugar queda donde iría si estuviera, por si se rellena después.
    expect(byKind(without, 'venue').box).toEqual(byKind(full, 'venue').box);
  });
});

describe('datos de los elementos', () => {
  it('se leen del partido, no se copian', () => {
    const element = byKind(templateElements('classic', data), 'venue');
    const moved = { ...data, match: { ...data.match, venue: 'Frontón' } };
    expect(elementText(element, moved)).toBe('Frontón');
  });

  it.each([
    ['fecha y hora', { date: '2026-12-07', time: '18:30' }, '7 de diciembre de 2026 · 18:30'],
    ['solo la hora', { date: '', time: '18:30' }, '18:30'],
    ['ninguna', { date: '', time: '' }, ''],
  ])('fecha y hora: %s', (_, match, expected) => {
    expect(elementText({ kind: 'datetime' }, { ...data, match: { ...data.match, ...match } })).toBe(expected);
  });

  it('un dato vacío o un equipo sin escudo no tiene nada que dibujar', () => {
    const empty = { ...data, match: { ...data.match, venue: '  ' } };
    const elements = templateElements('classic', empty);
    expect(hasContent(byKind(elements, 'venue'), empty, {})).toBe(false);
    const noLogo = { ...data, teams: { ...data.teams, B: { ...data.teams.B, logo: null } } };
    expect(hasContent(byKind(elements, 'logo-B'), noLogo, {})).toBe(false);
    expect(hasContent(byKind(elements, 'team-B'), noLogo, {})).toBe(true);
    expect(hasContent(added('x', { kind: 'image', image: 'falta' }), data, {})).toBe(false);
    expect(hasContent(added('x', { kind: 'image', image: 'a' }), data, { a: image })).toBe(true);
  });
});

describe('cambios', () => {
  it('al empezar a editarla es la clásica antes de la grabación, sin imágenes', () => {
    expect(materializeCover(data)).toEqual({
      template: 'classic',
      placement: { kind: 'before' },
      background: { kind: 'color' },
      veil: { color: '#000000', opacity: 0 },
      elements: templateElements('classic', data),
      images: {},
    });
  });

  it('cambiar de plantilla recoloca los datos, conserva los añadidos y lo oculto', () => {
    const start = materializeCover(data);
    const hidden = start.elements.map((element) =>
      element.kind === 'venue' ? { ...element, visible: false } : element,
    );
    const design: CoverDesign = { ...start, elements: [added('cartel'), ...hidden, added('texto')] };
    const changed = applyTemplate(design, 'versus', data);
    expect(changed.template).toBe('versus');
    const own = templateElements('versus', data).map((element) =>
      element.kind === 'venue' ? { ...element, visible: false } : element,
    );
    expect(changed.elements).toEqual([...own, added('cartel'), added('texto')]);
  });

  it('restablecer devuelve los datos a su sitio', () => {
    const start = materializeCover(data);
    const moved = start.elements.map((element) => ({ ...element, box: { ...element.box, x: 0 } }));
    const reset = applyTemplate({ ...start, elements: moved }, 'classic', data);
    expect(reset.elements).toEqual(start.elements);
  });

  it('quitar un elemento olvida su imagen si nadie más la usa', () => {
    const design: CoverDesign = {
      ...materializeCover(data),
      background: { kind: 'image', image: 'b', fit: 'cover' },
      elements: [added('x', { kind: 'image', image: 'a' }), added('y', { kind: 'image', image: 'b' })],
      images: { a: image, b: image },
    };
    expect(removeCoverElement(design, 'x').images).toEqual({ b: image });
    // El fondo sigue usando «b».
    expect(removeCoverElement(design, 'y').images).toEqual({ a: image, b: image });
    const noBackground = setCoverBackground(design, { kind: 'transparent' });
    expect(noBackground.images).toEqual({ a: image, b: image });
    expect(removeCoverElement(noBackground, 'y').images).toEqual({ a: image });
    expect(pruneCoverImages(design)).toBe(design);
  });
});

describe('cajas', () => {
  it.each([
    [{ x: -5, y: 2, width: 10, height: 10 }, { x: 0, y: 2, width: 10, height: 10 }],
    [{ x: 95, y: 98, width: 10, height: 10 }, { x: 90, y: 90, width: 10, height: 10 }],
    [{ x: 10, y: 10, width: 150, height: 5 }, { x: 0, y: 10, width: 100, height: 5 }],
  ])('se quedan enteras dentro de la portada: %j', (box, expected) => {
    expect(clampBox(box)).toEqual(expected);
  });

  it('se dibujan en unidades de diseño', () => {
    expect(toDesignUnits({ x: 50, y: 50, width: 25, height: 10 })).toEqual({
      x: 960,
      y: 540,
      width: 480,
      height: 108,
    });
  });
});
