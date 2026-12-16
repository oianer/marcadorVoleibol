// Dibujo de las piezas de patrocinio (S3, S5): la misma imagen para la vista previa y para el vídeo.
// Función pura. Usa solo lo que admite el motor, como el marcador; ver `scoreboard-svg.ts`.
import { INTRO_SIZE } from './package-format';
import type {
  CarouselPiece,
  ClosingPiece,
  FixedPiece,
  HorizontalAnchor,
  ScoreboardDesign,
  SponsorPiece,
  SponsorPosition,
  TeamLogo,
  TickerPiece,
  VerticalAnchor,
} from './project';
import type { Size } from './scoreboard-placement';
import { cleanText, fit, label, logoUrl, tag, type TextMeasurer } from './scoreboard-svg';
import type { Sponsor } from './sponsor';

export interface SponsorDrawing extends Size {
  readonly svg: string;
}

/** Lo que las piezas toman del diseño del marcador. */
type Look = Pick<ScoreboardDesign, 'colors' | 'fontFamily' | 'radius'>;

interface Rect extends Size {
  readonly x: number;
  readonly y: number;
}

/** Lo que ocupa a lo ancho un logo apaisado, como mucho, respecto a su alto. */
const LOGO_MAX_ASPECT = 3;
/** Entre los logos de un logo fijo, respecto a su alto. */
const FIXED_GAP = 0.25;
/** En unidades de diseño; caben a lo ancho en un vídeo vertical. */
const BUMPER = { width: 860, height: 180, padding: 24, bar: 10, logo: 260, name: 56, slogan: 34 } as const;
const PANEL = { width: 960, height: 540, padding: 48, gap: 36, opacity: 0.92 } as const;
const CLOSING = { margin: 100, title: 80, gap: 60 } as const;
/** Respecto al alto de la barra. */
const TICKER = { logo: 0.7, text: 0.4, textGap: 0.35, gap: 1 } as const;
/** Proporción con la que se reparten los logos en cuadrícula. */
const CELL_ASPECT = 1.6;

/** El mayor tamaño del logo que cabe en `box`, sin deformarlo. */
function contain(logo: Size, box: Size): Size {
  const factor = Math.min(box.width / logo.width, box.height / logo.height);
  return { width: logo.width * factor, height: logo.height * factor };
}

const logoBox = (height: number): Size => ({ width: height * LOGO_MAX_ASPECT, height });

// --- Piezas con un sitio en el vídeo ---

/** Las que se dibujan a su tamaño; no, la barra ni la pantalla final. */
export type PlacedPiece = Exclude<SponsorPiece, TickerPiece | ClosingPiece>;

const CENTERED: SponsorPosition = { anchor: 'middle-center', offsetX: 0, offsetY: 0 };

/** Dónde va, para `placeScoreboard` a escala 1. */
export function piecePosition(piece: PlacedPiece): SponsorPosition {
  return piece.kind === 'breaks' ? CENTERED : piece.position;
}

/**
 * El tamaño de todas las imágenes de una pieza, en unidades de diseño y entero. `sponsors`, todos los
 * que muestra, no solo los de un momento.
 */
export function sponsorPieceSize(piece: PlacedPiece, sponsors: readonly Sponsor[]): Size {
  switch (piece.kind) {
    case 'fixed': {
      const { width, height } = fixedLayout(piece, sponsors);
      return { width: Math.ceil(width), height: Math.ceil(height) };
    }
    case 'carousel': {
      const widths = sponsors.map(({ logo }) => contain(logo, logoBox(piece.size)).width);
      return { width: Math.ceil(Math.max(1, ...widths)), height: Math.ceil(piece.size) };
    }
    case 'bumper':
      return { width: BUMPER.width, height: BUMPER.height };
    case 'breaks':
      return { width: PANEL.width, height: PANEL.height };
  }
}

/**
 * Un estado de una pieza: `shown`, los que se ven en ese momento; `sponsors`, todos los suyos. Con los
 * logos ya reducidos a su `sponsorLogoBox`.
 */
export function drawSponsorPiece(
  piece: PlacedPiece,
  shown: readonly Sponsor[],
  sponsors: readonly Sponsor[],
  design: Look,
  measure: TextMeasurer,
): SponsorDrawing {
  const size = sponsorPieceSize(piece, sponsors);
  const content = () => {
    switch (piece.kind) {
      case 'fixed': {
        const { rects } = fixedLayout(piece, shown);
        const logos = shown.map(({ logo }, index) => image(logo, rects[index]!));
        return tag('g', { opacity: piece.opacity }, logos.join(''));
      }
      case 'carousel':
        return shown.map(({ logo }) => image(logo, towardsAnchor(piece, logo, size))).join('');
      case 'bumper':
        return shown.map((sponsor) => drawBumper(sponsor, design, measure)).join('');
      case 'breaks': {
        const background = tag('rect', {
          x: 0,
          y: 0,
          ...size,
          rx: Math.min(design.radius * 2, PANEL.padding),
          fill: design.colors.background,
          opacity: PANEL.opacity,
        });
        return background + logoGrid(shown, PANEL_AREA, PANEL.gap);
      }
    }
  };
  return root(size, content());
}

/** Uno tras otro, en fila o en columna, centrados en el otro sentido. */
function fixedLayout(
  { arrangement, size }: Pick<FixedPiece, 'arrangement' | 'size'>,
  sponsors: readonly Sponsor[],
): Size & { readonly rects: readonly Rect[] } {
  const sizes = sponsors.map(({ logo }) => contain(logo, logoBox(size)));
  const row = arrangement === 'row';
  const along = (item: Size) => (row ? item.width : item.height);
  const across = (item: Size) => (row ? item.height : item.width);
  const breadth = Math.max(1, ...sizes.map(across));
  const gap = size * FIXED_GAP;
  let next = 0;
  const rects = sizes.map((item) => {
    const start = next;
    next += along(item) + gap;
    const side = (breadth - across(item)) / 2;
    return row ? { x: start, y: side, ...item } : { x: side, y: start, ...item };
  });
  const length = Math.max(1, next - gap);
  return row ? { width: length, height: breadth, rects } : { width: breadth, height: length, rects };
}

/** Pegado al borde del anclaje, para que un logo estrecho no quede descolgado. */
function towardsAnchor({ position, size }: CarouselPiece, logo: TeamLogo, box: Size): Rect {
  const drawn = contain(logo, logoBox(size));
  const [vertical, horizontal] = position.anchor.split('-') as [VerticalAnchor, HorizontalAnchor];
  return {
    x: before(horizontal, box.width - drawn.width),
    y: before(vertical, box.height - drawn.height),
    ...drawn,
  };
}

/** Lo que queda antes de algo en un espacio libre, según el anclaje. */
function before(anchor: VerticalAnchor | HorizontalAnchor, free: number): number {
  if (anchor === 'left' || anchor === 'top') return 0;
  return anchor === 'right' || anchor === 'bottom' ? free : free / 2;
}

const BUMPER_LOGO: Rect = {
  x: BUMPER.bar + BUMPER.padding,
  y: BUMPER.padding,
  width: BUMPER.logo,
  height: BUMPER.height - 2 * BUMPER.padding,
};

/** El rótulo de la cortinilla: el logo, el nombre y, si tiene, el lema. */
function drawBumper({ name, slogan, logo }: Sponsor, design: Look, measure: TextMeasurer): string {
  const { colors, fontFamily } = design;
  const { width, height, padding, bar } = BUMPER;
  const left = BUMPER_LOGO.x + BUMPER_LOGO.width + padding;
  const line = (text: string, size: number, centerY: number, opacity?: number) => {
    const fitted = fit(size, width - padding - left, measure(text, fontFamily));
    return label(text, left, centerY, fitted, fontFamily, colors.text, 'start', opacity);
  };
  const title = cleanText(name);
  const motto = cleanText(slogan);
  return (
    tag('rect', { x: 0, y: 0, width, height, fill: colors.background }) +
    tag('rect', { x: 0, y: 0, width: bar, height, fill: colors.secondary }) +
    centered(logo, BUMPER_LOGO) +
    line(title, BUMPER.name, height * (motto ? 0.38 : 0.5)) +
    (motto ? line(motto, BUMPER.slogan, height * 0.7, 0.85) : '')
  );
}

// --- Barra de desplazamiento ---

/**
 * La tira de la barra, una sola vez y sin la franja de fondo, que no se mueve. Mide el alto de la barra
 * y termina con el hueco hasta el siguiente logo: puesta una tras otra, no se nota dónde empieza (S4).
 */
export function drawTickerStrip(
  { height, showSlogans }: Pick<TickerPiece, 'height' | 'showSlogans'>,
  sponsors: readonly Sponsor[],
  { colors, fontFamily }: Pick<Look, 'colors' | 'fontFamily'>,
  measure: TextMeasurer,
): SponsorDrawing {
  let x = 0;
  let content = '';
  for (const { logo, slogan } of sponsors) {
    const size = contain(logo, logoBox(height * TICKER.logo));
    content += image(logo, { x, y: (height - size.height) / 2, ...size });
    x += size.width;
    const text = showSlogans ? cleanText(slogan) : '';
    if (text) {
      const fontSize = height * TICKER.text;
      x += height * TICKER.textGap;
      content += label(text, x, height / 2, fontSize, fontFamily, colors.text, 'start');
      x += measure(text, fontFamily) * fontSize;
    }
    x += height * TICKER.gap;
  }
  return root({ width: Math.max(1, Math.ceil(x)), height: Math.ceil(height) }, content);
}

// --- Pantalla final ---

/** Como las de la presentación: de `INTRO_SIZE` y con el fondo del diseño. */
export function drawClosing(
  piece: Pick<ClosingPiece, 'title'>,
  sponsors: readonly Sponsor[],
  { colors, fontFamily }: Pick<Look, 'colors' | 'fontFamily'>,
  measure: TextMeasurer,
): SponsorDrawing {
  const title = cleanText(piece.title);
  const size = fit(CLOSING.title, INTRO_SIZE.width - 2 * CLOSING.margin, measure(title, fontFamily));
  const center = CLOSING.margin + CLOSING.title / 2;
  return root(
    INTRO_SIZE,
    tag('rect', { x: 0, y: 0, ...INTRO_SIZE, fill: colors.background }) +
      (title && label(title, INTRO_SIZE.width / 2, center, size, fontFamily, colors.text, 'middle')) +
      logoGrid(sponsors, closingArea(piece), CLOSING.gap),
  );
}

/** El sitio de los logos: bajo el título, si lo hay. */
function closingArea({ title }: Pick<ClosingPiece, 'title'>): Rect {
  const { margin, gap } = CLOSING;
  const y = cleanText(title) ? margin + CLOSING.title + gap : margin;
  return { x: margin, y, width: INTRO_SIZE.width - 2 * margin, height: INTRO_SIZE.height - margin - y };
}

// --- Común ---

const PANEL_AREA: Rect = {
  x: PANEL.padding,
  y: PANEL.padding,
  width: PANEL.width - 2 * PANEL.padding,
  height: PANEL.height - 2 * PANEL.padding,
};

/**
 * La caja en la que se encaja cada logo de una pieza que muestra `count`, para reducirlo a ella antes
 * de dibujarlo, como los escudos.
 */
export function sponsorLogoBox(piece: SponsorPiece, count: number): Size {
  switch (piece.kind) {
    case 'fixed':
    case 'carousel':
      return logoBox(piece.size);
    case 'ticker':
      return logoBox(piece.height * TICKER.logo);
    case 'bumper':
      return BUMPER_LOGO;
    case 'breaks':
      return gridCells(Math.max(1, count), PANEL_AREA, PANEL.gap)[0]!;
    case 'closing':
      return gridCells(Math.max(1, count), closingArea(piece), CLOSING.gap)[0]!;
  }
}

function logoGrid(sponsors: readonly Sponsor[], area: Rect, gap: number): string {
  const cells = gridCells(sponsors.length, area, gap);
  return sponsors.map(({ logo }, index) => centered(logo, cells[index]!)).join('');
}

/** En las filas y columnas que más grandes dejan los logos; la última fila, centrada. */
function gridCells(count: number, area: Rect, gap: number): Rect[] {
  let columns = 1;
  let best = 0;
  // Con muchos, el hueco nunca pasa de la mitad del sitio de cada uno.
  const side = (total: number, parts: number) => Math.max(total / parts - gap, total / parts / 2);
  for (let option = 1; option <= count; option++) {
    const rows = Math.ceil(count / option);
    const scale = Math.min(side(area.width, option) / CELL_ASPECT, side(area.height, rows));
    if (scale > best) [columns, best] = [option, scale];
  }
  const rows = Math.ceil(count / columns);
  const pitch = { width: area.width / columns, height: area.height / rows };
  const cell = { width: side(area.width, columns), height: side(area.height, rows) };
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const inRow = Math.min(columns, count - row * columns);
    const left = area.x + (area.width - pitch.width * inRow) / 2;
    return {
      x: left + pitch.width * (index % columns) + (pitch.width - cell.width) / 2,
      y: area.y + pitch.height * row + (pitch.height - cell.height) / 2,
      ...cell,
    };
  });
}

function centered(logo: TeamLogo, box: Rect): string {
  const size = contain(logo, box);
  return image(logo, {
    x: box.x + (box.width - size.width) / 2,
    y: box.y + (box.height - size.height) / 2,
    ...size,
  });
}

function image(logo: TeamLogo, { x, y, width, height }: Rect): string {
  return tag('image', { x, y, width, height, href: logoUrl(logo) });
}

function root({ width, height }: Size, content: string): SponsorDrawing {
  const svg = tag(
    'svg',
    { xmlns: 'http://www.w3.org/2000/svg', width, height, viewBox: `0 0 ${width} ${height}` },
    content,
  );
  return { svg, width, height };
}
