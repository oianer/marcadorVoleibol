import { describe, expect, it } from 'vitest';
import { createDesign } from './create-project';
import { INTRO_SIZE } from './package-format';
import { placeScoreboard } from './scoreboard-placement';
import type { Sponsor } from './sponsor';
import { createSponsorPiece } from './sponsor-pieces';
import {
  drawClosing,
  drawSponsorPiece,
  drawTickerStrip,
  piecePosition,
  sponsorLogoBox,
  sponsorPieceSize,
  type PlacedPiece,
} from './sponsor-svg';
import { fakePng, sampleSponsor } from './sponsor.testing';

const measure = (text: string) => text.length * 0.5;
const design = createDesign('x');

const WIDE = sampleSponsor('Panadería Goxua', { slogan: 'Pan de siempre', logo: fakePng(1000, 100) });
const TALL = sampleSponsor('Bar', { logo: fakePng(100, 400) });
const SQUARE = sampleSponsor('Óptica <Mar> & Cía.', { slogan: 'Ver "bien"', logo: fakePng(64, 64) });
const ALL = [WIDE, TALL, SQUARE];

type Attributes = Readonly<Record<string, string>>;

const attributesOf = (svg: string, name: string): Attributes[] =>
  [...svg.matchAll(new RegExp(`<${name} ([^>]*?)/?>`, 'g'))].map(([, list = '']) =>
    Object.fromEntries([...list.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value])),
  );
const boxes = (svg: string) =>
  attributesOf(svg, 'image').map(({ x, y, width, height }) => ({
    x: Number(x),
    y: Number(y),
    width: Number(width),
    height: Number(height),
  }));
const texts = (svg: string) => [...svg.matchAll(/<text[^>]*>([^<]*)</g)].map((match) => match[1]);

/** Cada logo con su proporción, dentro de la imagen y sin pisar a otro. */
function expectTidyLogos(svg: string, size: { width: number; height: number }, sponsors: readonly Sponsor[]) {
  const logos = boxes(svg);
  expect(logos).toHaveLength(sponsors.length);
  logos.forEach((box, index) => {
    const { logo } = sponsors[index]!;
    expect(box.width / box.height).toBeCloseTo(logo.width / logo.height, 1);
    expect(box.x).toBeGreaterThanOrEqual(-0.01);
    expect(box.y).toBeGreaterThanOrEqual(-0.01);
    expect(box.x + box.width).toBeLessThanOrEqual(size.width + 0.01);
    expect(box.y + box.height).toBeLessThanOrEqual(size.height + 0.01);
    for (const other of logos.slice(0, index)) {
      const apart =
        box.x >= other.x + other.width - 0.01 ||
        other.x >= box.x + box.width - 0.01 ||
        box.y >= other.y + other.height - 0.01 ||
        other.y >= box.y + box.height - 0.01;
      expect(apart).toBe(true);
    }
  });
}

const PLACED: readonly PlacedPiece[] = [
  createSponsorPiece('fixed', []),
  { ...createSponsorPiece('fixed', []), arrangement: 'column' },
  createSponsorPiece('carousel', []),
  createSponsorPiece('bumper', []),
  createSponsorPiece('breaks', []),
];

describe.each(PLACED.map((piece) => [piece.kind, piece] as const))('pieza %s', (_, piece) => {
  const several = piece.kind === 'fixed' || piece.kind === 'breaks';

  it('todas sus imágenes miden lo mismo, en enteros, sin deformar ni sacar logos', () => {
    const size = sponsorPieceSize(piece, ALL);
    expect(Number.isInteger(size.width) && Number.isInteger(size.height)).toBe(true);
    for (const shown of several ? [ALL] : ALL.map((sponsor) => [sponsor])) {
      const drawing = drawSponsorPiece(piece, shown, ALL, design, measure);
      expect(drawing).toMatchObject(size);
      expectTidyLogos(drawing.svg, size, shown);
    }
  });

  it.each([
    [1920, 1080],
    [1080, 1920],
    [640, 360],
  ])('cabe en un vídeo de %d × %d', (width, height) => {
    const place = placeScoreboard(
      sponsorPieceSize(piece, ALL),
      { position: piecePosition(piece), scale: 1 },
      { width, height },
    );
    expect(place.x).toBeGreaterThanOrEqual(0);
    expect(place.y).toBeGreaterThanOrEqual(0);
    expect(place.x + place.width).toBeLessThanOrEqual(width);
    expect(place.y + place.height).toBeLessThanOrEqual(height);
  });
});

describe('logo fijo', () => {
  it('en fila o en columna, con su opacidad', () => {
    const fixed = { ...createSponsorPiece('fixed', []), opacity: 0.8 };
    const row = drawSponsorPiece(fixed, ALL, ALL, design, measure);
    const column = drawSponsorPiece({ ...fixed, arrangement: 'column' }, ALL, ALL, design, measure);
    expect(attributesOf(row.svg, 'g')[0]!.opacity).toBe('0.8');
    expect(row.height).toBe(fixed.size);
    expect(column.height).toBeGreaterThan(row.height);
    const xs = boxes(row.svg).map(({ x }) => x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  });
});

describe('carrusel', () => {
  it('el logo estrecho se pega al borde del anclaje', () => {
    const carousel = createSponsorPiece('carousel', []);
    const at = (anchor: 'bottom-left' | 'bottom-right') => {
      const piece = { ...carousel, position: { ...carousel.position, anchor } };
      const { svg, width } = drawSponsorPiece(piece, [TALL], ALL, design, measure);
      const [box] = boxes(svg);
      return { left: box!.x, right: width - box!.x - box!.width };
    };
    expect(at('bottom-left').left).toBeCloseTo(0, 2);
    expect(at('bottom-right').right).toBeCloseTo(0, 2);
  });
});

describe('cortinilla', () => {
  const draw = (sponsor: Sponsor) =>
    drawSponsorPiece(createSponsorPiece('bumper', []), [sponsor], [sponsor], design, measure).svg;

  it('logo, nombre y lema con la tipografía y los colores del diseño', () => {
    const svg = draw(WIDE);
    expect(texts(svg)).toEqual(['Panadería Goxua', 'Pan de siempre']);
    expect(attributesOf(svg, 'text')[0]).toMatchObject({
      'font-family': design.fontFamily,
      fill: design.colors.text,
    });
    expect(attributesOf(svg, 'rect')[0]!.fill).toBe(design.colors.background);
  });

  it('sin lema, solo el nombre; escapa los textos', () => {
    expect(texts(draw(TALL))).toEqual(['Bar']);
    expect(texts(draw(SQUARE))[0]).toBe('Óptica &lt;Mar&gt; &amp; Cía.');
  });

  it('un nombre y un lema del máximo caben', () => {
    const svg = draw({ ...WIDE, name: 'M'.repeat(60), slogan: 'M'.repeat(80) });
    const { width } = sponsorPieceSize(createSponsorPiece('bumper', []), [WIDE]);
    for (const [index, length] of [60, 80].entries()) {
      const text = attributesOf(svg, 'text')[index]!;
      expect(Number(text.x) + length * 0.5 * Number(text['font-size'])).toBeLessThanOrEqual(width);
    }
  });
});

describe('barra de desplazamiento', () => {
  const ticker = createSponsorPiece('ticker', []);

  it('los logos y sus lemas en orden, sin fondo y con el alto de la barra', () => {
    const strip = drawTickerStrip(ticker, ALL, design, measure);
    expect(strip.height).toBe(ticker.height);
    expect(Number.isInteger(strip.width)).toBe(true);
    expectTidyLogos(strip.svg, strip, ALL);
    expect(texts(strip.svg)).toEqual(['Pan de siempre', 'Ver &quot;bien&quot;']);
    expect(strip.svg).not.toContain('<rect');
  });

  it('termina con un hueco, para repetirla sin que se junten', () => {
    const { svg, width } = drawTickerStrip({ ...ticker, showSlogans: false }, ALL, design, measure);
    const last = boxes(svg).at(-1)!;
    expect(width - last.x - last.width).toBeGreaterThanOrEqual(ticker.height - 0.01);
    expect(texts(svg)).toEqual([]);
  });
});

describe('pantalla final', () => {
  const closing = createSponsorPiece('closing', []);

  it('el título y los logos, con el fondo del diseño', () => {
    const { svg, width, height } = drawClosing(closing, ALL, design, measure);
    expect({ width, height }).toEqual(INTRO_SIZE);
    expect(texts(svg)).toEqual(['Gracias a nuestros patrocinadores']);
    expect(attributesOf(svg, 'rect')[0]).toMatchObject({ fill: design.colors.background, width: '1920' });
    expectTidyLogos(svg, INTRO_SIZE, ALL);
    const title = attributesOf(svg, 'text')[0]!;
    for (const { y } of boxes(svg)) expect(y).toBeGreaterThan(Number(title.y));
  });

  it('sin título, los logos ocupan su sitio', () => {
    const { svg } = drawClosing({ title: ' ' }, [SQUARE], design, measure);
    expect(texts(svg)).toEqual([]);
    const withTitle = boxes(drawClosing(closing, [SQUARE], design, measure).svg)[0]!;
    expect(boxes(svg)[0]!.height).toBeGreaterThan(withTitle.height);
  });

  it.each([1, 2, 5, 8, 13, 30])('con %d logos ninguno se sale ni se pisa', (count) => {
    const sponsors = Array.from({ length: count }, (_, index) => ALL[index % ALL.length]!);
    expectTidyLogos(drawClosing(closing, sponsors, design, measure).svg, INTRO_SIZE, sponsors);
    const breaks = createSponsorPiece('breaks', []);
    const panel = drawSponsorPiece(breaks, sponsors, sponsors, design, measure);
    expectTidyLogos(panel.svg, panel, sponsors);
  });
});

describe('caja de los logos', () => {
  it('ningún logo se dibuja mayor que la caja a la que se reduce', () => {
    for (const piece of PLACED) {
      const box = sponsorLogoBox(piece, ALL.length);
      const shown = piece.kind === 'carousel' || piece.kind === 'bumper' ? [WIDE] : ALL;
      for (const { width, height } of boxes(drawSponsorPiece(piece, shown, ALL, design, measure).svg)) {
        expect(width).toBeLessThanOrEqual(box.width + 0.01);
        expect(height).toBeLessThanOrEqual(box.height + 0.01);
      }
    }
  });
});
