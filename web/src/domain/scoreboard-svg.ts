// Dibujo del marcador: la misma imagen para la vista previa y para el vídeo (D1, D2). Función pura.
//
// Solo usa rectángulos, textos e imágenes embebidas, que el navegador y resvg dibujan igual. En el
// navegador debe insertarse en la página: dentro de un <img> no tendría acceso a las tipografías.
import type { MatchLog, MatchState } from './match-state';
import type {
  Color,
  FontFamily,
  NameStyle,
  PerTeam,
  Score,
  ScoreboardDesign,
  Team,
  TeamId,
  TeamLogo,
  VerticalAnchor,
} from './project';

/** Lo que cambia en el marcador durante el partido. */
export interface ScoreboardState {
  readonly score: Score;
  readonly setsWon: Score;
  readonly serving: TeamId;
  /** Tiempos muertos pedidos en el set y máximo por equipo. */
  readonly timeouts: Score;
  readonly maxTimeouts: number;
  /** Equipo que nombra el letrero de tiempo muerto; `null` si no se ve. */
  readonly timeoutNotice: TeamId | null;
}

/** Ancho de un texto en negrita, en proporción al tamaño de letra. */
export type TextMeasurer = (text: string, fontFamily: FontFamily) => number;

export interface ScoreboardDrawing {
  readonly svg: string;
  /** En unidades de diseño. No depende del estado: todas las imágenes de un diseño miden igual. */
  readonly width: number;
  readonly height: number;
  /** El marcador dentro de la imagen, que puede incluir además la franja del letrero. */
  readonly board: { readonly top: number; readonly height: number };
}

/** Altura de las mayúsculas y las cifras respecto al tamaño de letra; es la de cada archivo. */
const CAP_HEIGHT: Record<FontFamily, number> = {
  Inter: 0.728,
  Oswald: 0.81,
  'Barlow Condensed': 0.7,
  Rajdhani: 0.643,
};

/** Hueco entre los elementos de una celda y hasta sus lados. */
const PADDING = 12;
const PADDING_Y = 8;
/** Ancho máximo del nombre y lado de la marca de saque, respecto al tamaño de letra del nombre. */
const NAME_MAX_WIDTH = 10;
const SERVE_SIZE = 0.4;
/** Lo que bajan de la línea base letras como la «g», respecto al tamaño de letra. */
const DESCENDER = 0.2;
/** Tamaño de los sets ganados respecto al de los puntos. */
const SETS_SIZE = 0.75;
/** Lado máximo de las marcas de tiempos muertos y letra del letrero, respecto a la del nombre. */
const MARK_SIZE = 0.28;
const NOTICE_SIZE = 0.7;
/** Hueco sobre las marcas y entre el marcador y el letrero. */
const MARKS_GAP = 4;
const NOTICE_GAP = 8;
const MARK_OFF_OPACITY = 0.3;

const TEAM_IDS = ['A', 'B'] as const;

/** Lo que muestra el marcador en un momento. Antes del primer set, el estado inicial. */
export function scoreboardState(
  { rules, initialState }: Pick<MatchLog, 'rules' | 'initialState'>,
  { set, setsWon }: MatchState,
  timeoutNotice: TeamId | null = null,
): ScoreboardState {
  const { score, serving, timeouts } = set ?? initialState;
  const { maxTimeouts } = set?.rules ?? rules.sets[initialState.setNumber - 1]!;
  return { score, setsWon, serving, timeouts, maxTimeouts, timeoutNotice };
}

/** El mayor máximo de tiempos muertos de un proyecto: las marcas a las que hay que dejar sitio. */
export function mostTimeouts({ rules, events }: Pick<MatchLog, 'rules' | 'events'>): number {
  const started = events.flatMap((event) => (event.type === 'set_start' ? [event.payload] : []));
  return Math.max(0, ...[...rules.sets, ...started].map(({ maxTimeouts }) => maxTimeouts));
}

/**
 * Los escudos deben venir ya reducidos; ver `withScoreboardLogos`. `markSlots` es `mostTimeouts`:
 * el tamaño no cambia aunque los sets tengan máximos distintos (E6).
 */
export function drawScoreboard(
  design: ScoreboardDesign,
  teams: PerTeam<Team>,
  state: ScoreboardState,
  measure: TextMeasurer,
  markSlots: number,
): ScoreboardDrawing {
  const rows = layOut(design, teams, state, measure, markSlots).filter((row) => row.length > 0);
  if (rows.length === 0) return wrap(1, 1, '');

  const { border, radius, gap } = design;
  const inset = border.width + gap;
  const cells = rows.flat();
  const hosts = cells.filter((cell) => cell.marks !== null);
  const markSide = Math.min(
    design.sizes.name * MARK_SIZE,
    ...hosts.map((cell) => cell.marks!.space / marksWidth(markSlots, 1)),
  );
  const strip = hosts.length > 0 ? MARKS_GAP + markSide : 0;
  // El escudo sube para quedar, con sus marcas, centrado; el resto no se mueve del centro.
  const lift = strip / 2;
  // Las marcas de los dos equipos van a la misma altura, bajo el que más baje.
  const marksTop =
    MARKS_GAP +
    Math.max(...hosts.map(({ marks }) => marks!.below - (marks!.lifted ? lift : 0)));
  const marksBottom = hosts.length > 0 ? marksTop + markSide : 0;
  const rowHeight =
    Math.max(marksBottom * 2, ...cells.map((cell) => cell.height)) + PADDING_Y * 2;
  const rowWidth = (row: readonly Cell[]) =>
    row.reduce((sum, cell) => sum + cell.width, gap * (row.length - 1));
  const width = Math.ceil(Math.max(...rows.map(rowWidth)) + inset * 2);
  const height = Math.ceil(rows.length * (rowHeight + gap) - gap + inset * 2);
  const notice = noticeBand(design, height);
  const { top } = notice;

  const parts = [
    tag('rect', { x: 0, y: top, width, height, rx: radius, fill: design.colors.background }),
  ];
  // Esquinas concéntricas con las del fondo.
  const cellRadius = Math.max(0, radius - inset);
  rows.forEach((row, index) => {
    const y = top + inset + index * (rowHeight + gap);
    const center = y + rowHeight / 2;
    let x = inset;
    for (const cell of row) {
      if (cell.fill !== null) {
        const box = { x, y, width: cell.width, height: rowHeight, rx: cellRadius };
        parts.push(tag('rect', { ...box, fill: cell.fill }));
      }
      parts.push(cell.draw(x, center, lift));
      if (cell.marks) {
        parts.push(drawMarks(cell.marks, state, x, center + marksTop, markSide));
      }
      x += cell.width + gap;
    }
  });
  if (border.width > 0) {
    const half = border.width / 2;
    parts.push(
      tag('rect', {
        x: half,
        y: top + half,
        width: width - border.width,
        height: height - border.width,
        rx: Math.max(0, radius - half),
        fill: 'none',
        stroke: border.color,
        'stroke-width': border.width,
      }),
    );
  }
  const scoreboard = tag('g', { opacity: design.opacity }, parts.join(''));
  const shown =
    design.visible.timeoutNotice && state.timeoutNotice
      ? drawNotice(design, teams[state.timeoutNotice], width, notice.y, measure)
      : '';
  return wrap(width, notice.total, scoreboard + shown, { top, height });
}

// --- Tiempos muertos ---

/** Ancho de una fila de marcas, con medio lado entre ellas. */
function marksWidth(count: number, side: number): number {
  return side * (count + (count - 1) * 0.5);
}

/** `x` es el borde izquierdo de la celda e `y`, el superior de las marcas. */
function drawMarks(
  { team, color, center }: Marks,
  state: ScoreboardState,
  x: number,
  y: number,
  side: number,
): string {
  const { maxTimeouts } = state;
  const left = center - marksWidth(maxTimeouts, side) / 2;
  return Array.from({ length: maxTimeouts }, (_, index) =>
    tag('rect', {
      x: x + left + index * side * 1.5,
      y,
      width: side,
      height: side,
      fill: color,
      ...(index >= state.timeouts[team] && { opacity: MARK_OFF_OPACITY }),
    }),
  ).join('');
}

function noticeHeight({ sizes }: ScoreboardDesign): number {
  return Math.ceil(sizes.name * NOTICE_SIZE * 1.6);
}

/**
 * Dónde van el marcador (`top`) y el letrero (`y`) en la imagen, que mide `total`. La franja del
 * letrero se reserva aunque no se vea, para que el marcador no se mueva (E3).
 */
function noticeBand(design: ScoreboardDesign, height: number) {
  if (!design.visible.timeoutNotice) return { top: 0, y: 0, total: height };
  const band = noticeHeight(design) + NOTICE_GAP;
  const below = (top: number) => top + height + NOTICE_GAP;
  switch (design.position.anchor.split('-')[0] as VerticalAnchor) {
    case 'top':
      return { top: 0, y: below(0), total: height + band };
    case 'bottom':
      return { top: band, y: 0, total: height + band };
    case 'middle':
      return { top: band, y: below(band), total: height + band * 2 };
  }
}

/** Del ancho del marcador; si el texto no cabe, se reduce. */
function drawNotice(
  design: ScoreboardDesign,
  team: Team,
  width: number,
  y: number,
  measure: TextMeasurer,
): string {
  const { fontFamily, radius } = design;
  const { primary, text: color } = design.useTeamColors ? team.colors : design.colors;
  const height = noticeHeight(design);
  const text = `TIEMPO MUERTO · ${scoreboardName(team, design.nameStyle)}`;
  const padding = Math.min(PADDING, width / 10);
  const size = fit(
    design.sizes.name * NOTICE_SIZE,
    width - padding * 2,
    measure(text, fontFamily),
  );
  return (
    tag('rect', { x: 0, y, width, height, rx: Math.min(radius, height / 2), fill: primary }) +
    label(text, width / 2, y + height / 2, size, fontFamily, color, 'middle')
  );
}

// --- Distribución ---

interface Item {
  readonly width: number;
  readonly height: number;
  readonly draw: (x: number, centerY: number) => string;
  /** Lo que las marcas pueden tener encima. */
  readonly anchor?: Anchor;
}

interface Anchor {
  /** Centro, desde la izquierda, y ancho. */
  readonly center: number;
  readonly width: number;
  /** Lo que baja desde el centro de la fila. */
  readonly below: number;
  /** Sube para quedar centrado junto con las marcas. */
  readonly lifted?: boolean;
}

interface Marks {
  readonly team: TeamId;
  readonly color: Color;
  /** Centro del grupo, desde la izquierda de la celda, y ancho en el que tiene que caber. */
  readonly center: number;
  readonly space: number;
  /** De lo que tienen encima; ver `Anchor`. */
  readonly below: number;
  readonly lifted: boolean;
}

interface Cell extends Omit<Item, 'draw' | 'anchor'> {
  /** `lift`: lo que sube el escudo. */
  readonly draw: (x: number, centerY: number, lift: number) => string;
  /** `null`: se ve el fondo del marcador. */
  readonly fill: Color | null;
  /** Marcas de tiempos muertos que van bajo su contenido. */
  readonly marks: Marks | null;
}

/** Filas de celdas: una en el horizontal, con B en espejo, y una por equipo en el compacto. */
function layOut(
  design: ScoreboardDesign,
  teams: PerTeam<Team>,
  state: ScoreboardState,
  measure: TextMeasurer,
  markSlots: number,
): Cell[][] {
  const { visible, fontFamily, sizes, colors } = design;
  const compact = design.layout === 'compact';
  const showMarks = visible.timeouts && markSlots > 0;
  const teamColors = (id: TeamId) => (design.useTeamColors ? teams[id].colors : colors);

  const names = {
    A: scoreboardName(teams.A, design.nameStyle),
    B: scoreboardName(teams.B, design.nameStyle),
  };
  const nameSlot = Math.min(
    sizes.name * NAME_MAX_WIDTH,
    Math.max(
      0,
      ...TEAM_IDS.filter((id) => visible.name[id]).map(
        (id) => measure(names[id], fontFamily) * sizes.name,
      ),
    ),
  );

  const logoItem = (logo: TeamLogo): Item => ({
    width: sizes.logo,
    height: sizes.logo,
    anchor: { center: sizes.logo / 2, width: sizes.logo, below: sizes.logo / 2, lifted: true },
    draw: (x, y) =>
      tag('image', {
        x,
        y: y - sizes.logo / 2,
        width: sizes.logo,
        height: sizes.logo,
        href: logoUrl(logo),
      }),
  });

  const nameItem = (name: string, color: Color): Item => {
    const size = fit(sizes.name, nameSlot, measure(name, fontFamily));
    const textWidth = measure(name, fontFamily) * size;
    return {
      width: nameSlot,
      height: sizes.name * 1.2,
      anchor: {
        center: (compact ? textWidth : nameSlot) / 2,
        width: textWidth,
        below: size * (CAP_HEIGHT[fontFamily] / 2 + DESCENDER),
      },
      draw: (x, y) =>
        compact
          ? label(name, x, y, size, fontFamily, color, 'start')
          : label(name, x + nameSlot / 2, y, size, fontFamily, color, 'middle'),
    };
  };

  /** Ocupa su sitio aunque el equipo no saque. */
  const serveItem = (id: TeamId, color: Color): Item => {
    const side = sizes.name * SERVE_SIZE;
    return {
      width: side,
      height: side,
      draw: (x, y) =>
        state.serving === id
          ? tag('rect', { x, y: y - side / 2, width: side, height: side, rx: side / 2, fill: color })
          : '',
    };
  };

  const teamItems = (id: TeamId): Item[] => {
    const { logo } = teams[id];
    const { text } = teamColors(id);
    return [
      ...(visible.logo[id] && logo ? [logoItem(logo)] : []),
      ...(visible.name[id] && names[id] ? [nameItem(names[id], text)] : []),
      ...(visible.serve ? [serveItem(id, text)] : []),
    ];
  };
  const items = { A: teamItems('A'), B: teamItems('B') };
  const naturalWidth = (id: TeamId) =>
    items[id].reduce((sum, item) => sum + item.width + PADDING, PADDING);
  const widest = Math.max(naturalWidth('A'), naturalWidth('B'));

  const teamCell = (id: TeamId, mirrored: boolean): Cell => {
    // En el compacto las dos filas van alineadas.
    const natural = compact ? widest : naturalWidth(id);
    // Sin nada más, hay que dejar sitio a las marcas.
    const empty = natural === PADDING;
    const width = empty ? sizes.name + PADDING * 2 : natural;
    const ordered = mirrored ? [...items[id]].reverse() : items[id];
    let next = PADDING;
    const placed = ordered.map((item, index) => {
      // El saque es el último; en el compacto va pegado a la derecha.
      const toRight = compact && visible.serve && index === ordered.length - 1;
      const left = toRight ? width - PADDING - item.width : next;
      next += item.width + PADDING;
      return { item, left };
    });
    // Las marcas van bajo el escudo; sin él, bajo el nombre y, sin ninguno, en el centro.
    const [anchored] = items[id].flatMap((item) => placed.filter((p) => p.item === item && item.anchor));
    const anchor = anchored?.item.anchor;
    return {
      width,
      height: Math.max(0, ...items[id].map((item) => item.height)),
      fill: teamColors(id).primary,
      marks: showMarks
        ? {
            team: id,
            color: teamColors(id).text,
            center: anchor ? anchored.left + anchor.center : width / 2,
            space: anchor ? anchor.width + PADDING * 2 : width - PADDING * 2,
            // Sin escudo ni nombre, bajo el saque; sin nada, las marcas solas quedan centradas.
            below: anchor?.below ?? Math.max(0, ...items[id].map((item) => item.height / 2)),
            lifted: anchor?.lifted ?? items[id].length === 0,
          }
        : null,
      draw: (x, y, lift) =>
        placed
          .map(({ item, left }) => item.draw(x + left, item.anchor?.lifted ? y - lift : y))
          .join(''),
    };
  };

  // Los números tienen un ancho fijo para que el marcador no cambie de tamaño durante el partido.
  const digitWidth = Math.max(...[...'0123456789'].map((digit) => measure(digit, fontFamily)));
  const numberCell = (
    id: TeamId,
    value: number,
    digits: number,
    size: number,
    fill: Color | null,
    color: Color,
    withMarks: boolean,
  ): Cell => {
    const slot = digitWidth * digits * size;
    const width = slot + PADDING * 2;
    const text = String(value);
    const fitted = fit(size, slot, measure(text, fontFamily));
    return {
      width,
      height: size * 1.1,
      fill,
      marks: withMarks
        ? {
            team: id,
            color,
            center: width / 2,
            space: slot,
            // Con el tamaño sin reducir, para que no se muevan al cambiar el número.
            below: (size * CAP_HEIGHT[fontFamily]) / 2,
            lifted: false,
          }
        : null,
      draw: (x, y) => label(text, x + width / 2, y, fitted, fontFamily, color, 'middle'),
    };
  };

  const teamCells = (id: TeamId, mirrored: boolean): Cell[] => {
    const { secondary, text } = teamColors(id);
    const hasItems =
      items[id].length > 0 ||
      (compact && (items.A.length || items.B.length) > 0) ||
      (showMarks && !visible.score && !visible.setsWon);
    // Sin celda del equipo, las marcas van bajo sus puntos o, si no se ven, bajo sus sets.
    const underNumbers = showMarks && !hasItems;
    const setsSize = sizes.score * SETS_SIZE;
    const cells = [
      ...(hasItems ? [teamCell(id, mirrored)] : []),
      ...(visible.setsWon
        ? [numberCell(id, state.setsWon[id], 1, setsSize, secondary, text, underNumbers && !visible.score)]
        : []),
      ...(visible.score ? [numberCell(id, state.score[id], 2, sizes.score, null, colors.text, underNumbers)] : []),
    ];
    return mirrored ? cells.reverse() : cells;
  };

  return compact
    ? [teamCells('A', false), teamCells('B', false)]
    : [[...teamCells('A', false), ...teamCells('B', true)]];
}

/** El elegido en el diseño o, si el equipo no lo tiene, el completo. */
function scoreboardName(team: Team, style: NameStyle): string {
  const options = { full: team.name, short: team.shortName, abbreviation: team.abbreviation };
  return cleanText(options[style]) || cleanText(team.name);
}

/** Sin los caracteres que XML no admite ni espacios repetidos, que el SVG no muestra. */
function cleanText(text: string): string {
  return text
    .replace(/[^\t\n\r\u{20}-\u{d7ff}\u{e000}-\u{fffd}\u{10000}-\u{10ffff}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Tamaño de letra con el que el texto cabe en el ancho dado. */
function fit(size: number, maxWidth: number, textWidth: number): number {
  return textWidth * size > maxWidth ? maxWidth / textWidth : size;
}

// --- SVG ---

function wrap(
  width: number,
  height: number,
  content: string,
  board = { top: 0, height },
): ScoreboardDrawing {
  const svg = tag(
    'svg',
    { xmlns: 'http://www.w3.org/2000/svg', width, height, viewBox: `0 0 ${width} ${height}` },
    content,
  );
  return { svg, width, height, board };
}

function label(
  text: string,
  x: number,
  centerY: number,
  size: number,
  fontFamily: FontFamily,
  fill: Color,
  anchor: 'start' | 'middle',
): string {
  return tag(
    'text',
    {
      x,
      // Se calcula la línea base porque resvg y los navegadores no la alinean igual.
      y: centerY + (size * CAP_HEIGHT[fontFamily]) / 2,
      'font-family': fontFamily,
      'font-weight': '700',
      'font-size': size,
      'text-anchor': anchor,
      // Sin ajuste a píxeles: el ancho es el medido, a cualquier resolución.
      'text-rendering': 'geometricPrecision',
      fill,
    },
    escapeXml(text),
  );
}

/** Los atributos se escapan aquí; el contenido ya debe ser SVG. */
function tag(
  name: string,
  attributes: Readonly<Record<string, string | number>>,
  content = '',
): string {
  const list = Object.entries(attributes).map(([key, value]) => {
    const text = typeof value === 'number' ? String(Math.round(value * 1000) / 1000) : value;
    return ` ${key}="${escapeXml(text)}"`;
  });
  return content ? `<${name}${list.join('')}>${content}</${name}>` : `<${name}${list.join('')}/>`;
}

function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const logoUrls = new WeakMap<TeamLogo, string>();

/** Se recuerda porque la vista previa se redibuja con cada cambio. */
function logoUrl(logo: TeamLogo): string {
  let url = logoUrls.get(logo);
  if (url === undefined) {
    let binary = '';
    for (const byte of logo.png) binary += String.fromCharCode(byte);
    url = `data:image/png;base64,${btoa(binary)}`;
    logoUrls.set(logo, url);
  }
  return url;
}
