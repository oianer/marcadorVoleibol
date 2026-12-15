// Dibujo de la portada y la alineación: la misma imagen para la vista previa y para el vídeo (F1).
// Función pura. Usa solo lo que admite el motor, como el marcador; ver `scoreboard-svg.ts`.
import { INTRO_SIZE } from './package-format';
import { lineupTeams, type PresentationScreenKind } from './presentation';
import {
  elementText,
  hasContent,
  LINE,
  TEAM_BAR,
  teamOf,
  templateElements,
  toDesignUnits,
} from './cover';
import type {
  Color,
  CoverDesign,
  CoverElement,
  MatchInfo,
  PerTeam,
  Player,
  ScoreboardDesign,
  Team,
  TeamLogo,
} from './project';
import { cleanText, fit, label, logoUrl, tag, type TextMeasurer } from './scoreboard-svg';

const { width: WIDTH, height: HEIGHT } = INTRO_SIZE;

/** Lado de los escudos, que hay que dar ya reducidos a él: ver `withScoreboardLogos`. */
export const INTRO_LOGO_SIZE = 280;

export interface PresentationSource {
  readonly match: MatchInfo;
  /** Con los escudos reducidos. */
  readonly teams: PerTeam<Team>;
  readonly design: ScoreboardDesign;
  /** La de `presentation.cover.design`; sin ella, la plantilla «Clásica». */
  readonly cover?: CoverDesign;
}

export function drawPresentationScreen(
  kind: PresentationScreenKind,
  source: PresentationSource,
  measure: TextMeasurer,
): string {
  return kind === 'cover' ? drawCover(source, measure) : drawLineup(source, measure);
}

// --- Portada ---

/**
 * Los elementos de la portada en su orden de capas, sobre su fondo (P1, P3). Sin diseño propio, la
 * plantilla «Clásica» con los datos de ahora: escudos y nombres de los equipos y, de los demás datos,
 * solo los que estén rellenos.
 */
export function drawCover(source: PresentationSource, measure: TextMeasurer): string {
  const { cover, design } = source;
  const elements = cover?.elements ?? templateElements('classic', source);
  const images = cover?.images ?? {};
  const content = elements
    .filter((element) => element.visible && hasContent(element, source, images))
    .map((element) => drawElement(element, source, images, measure))
    .join('');
  const background = cover ? coverBackground(cover, design) : solid(design.colors.background);
  return root(background + content);
}

/** Del degradado del fondo. */
const GRADIENT_ID = 'cover-background';

function coverBackground({ background, veil, images }: CoverDesign, design: ScoreboardDesign): string {
  const full = { x: 0, y: 0, width: WIDTH, height: HEIGHT };
  let drawn = '';
  switch (background.kind) {
    case 'color':
      drawn = solid(background.color ?? design.colors.background);
      break;
    case 'gradient': {
      const radians = (background.angle * Math.PI) / 180;
      const dx = Math.cos(radians) / 2;
      const dy = Math.sin(radians) / 2;
      const stops =
        tag('stop', { offset: 0, 'stop-color': background.from }) +
        tag('stop', { offset: 1, 'stop-color': background.to });
      const gradient = tag(
        'linearGradient',
        { id: GRADIENT_ID, x1: 0.5 - dx, y1: 0.5 - dy, x2: 0.5 + dx, y2: 0.5 + dy },
        stops,
      );
      drawn = tag('defs', {}, gradient) + tag('rect', { ...full, fill: `url(#${GRADIENT_ID})` });
      break;
    }
    case 'image': {
      // Entera, con el color de fondo alrededor, o recortada para cubrir la portada.
      const image = images[background.image];
      const slice = background.fit === 'cover' ? { preserveAspectRatio: 'xMidYMid slice' } : {};
      drawn = solid(design.colors.background);
      if (image) drawn += tag('image', { ...full, href: logoUrl(image), ...slice });
      break;
    }
    case 'transparent':
      break;
  }
  if (veil.opacity > 0) drawn += tag('rect', { ...full, fill: veil.color, opacity: veil.opacity });
  return drawn;
}

function drawElement(
  element: CoverElement,
  source: PresentationSource,
  images: CoverDesign['images'],
  measure: TextMeasurer,
): string {
  const { design, teams } = source;
  const { x, y, width, height } = toDesignUnits(element.box);
  const { style } = element;
  const opacity = style.opacity === undefined ? {} : { opacity: style.opacity };
  const fontFamily = style.fontFamily ?? design.fontFamily;
  const align = style.align ?? 'middle';
  const anchorX = align === 'start' ? x : align === 'end' ? x + width : x + width / 2;
  const image = (png: TeamLogo) =>
    tag('image', { x, y, width, height, href: logoUrl(png), ...opacity });

  switch (element.kind) {
    case 'logo-A':
    case 'logo-B':
      return image(teams[teamOf(element.kind)].logo!);
    case 'image':
      return image(images[element.image!]!);
    case 'band':
      return tag('rect', { x, y, width, height, fill: style.color ?? design.colors.primary, ...opacity });
    case 'team-A':
    case 'team-B': {
      // El nombre y, con los colores de los equipos, una raya de su color debajo.
      const text = elementText(element, source);
      const nominal = height / (LINE + TEAM_BAR);
      const size = fit(nominal, width, measure(text, fontFamily));
      const center = y + (nominal * LINE) / 2;
      const color = style.color ?? design.colors.text;
      const name = label(text, anchorX, center, size, fontFamily, color, align, style.opacity);
      if (!design.useTeamColors) return name;
      const textWidth = measure(text, fontFamily) * size;
      const left =
        align === 'start' ? x : align === 'end' ? x + width - textWidth : anchorX - textWidth / 2;
      const bar = tag('rect', {
        x: left,
        y: y + nominal * LINE,
        width: textWidth,
        height: nominal * TEAM_BAR,
        rx: (nominal * TEAM_BAR) / 2,
        fill: teams[teamOf(element.kind)].colors.primary,
        ...opacity,
      });
      return name + bar;
    }
    default: {
      const text = elementText(element, source);
      const secondary = element.kind === 'competition' || element.kind === 'versus';
      const color = style.color ?? (secondary ? design.colors.secondary : design.colors.text);
      const size = fit(height / LINE, width, measure(text, fontFamily));
      return label(text, anchorX, y + height / 2, size, fontFamily, color, align, style.opacity);
    }
  }
}

export { formatDate } from './cover';

// --- Alineación ---

const LINEUP = {
  /** Arriba y abajo: con 14 personas, cada fila aprovecha el alto. */
  margin: 60,
  columnWidth: 800,
  columnGap: 120,
  logo: 96,
  teamName: 56,
  /** Entre el escudo y el nombre, y entre el dorsal y el nombre. */
  inner: 24,
  /** Bajo la cabecera de cada columna. */
  headerGap: 28,
  headerBar: 6,
  maxRow: 80,
  rowGap: 8,
  /** Del dorsal, alineado a la derecha. */
  numberWidth: 90,
  /** Tamaño de letra respecto a la fila. */
  text: 0.62,
} as const;

/** Una columna por equipo con alineación, en el orden de su lista; si solo hay uno, centrada. */
export function drawLineup({ teams, design }: PresentationSource, measure: TextMeasurer): string {
  const shown = lineupTeams({ teams });
  if (shown.length === 0) return screen(design, '');
  const most = Math.max(...shown.map((id) => teams[id].players.length));

  const headerHeight = Math.max(LINEUP.logo, LINEUP.teamName * LINE) + LINEUP.headerBar;
  const available = HEIGHT - 2 * LINEUP.margin - headerHeight - LINEUP.headerGap;
  const rowHeight = Math.min(LINEUP.maxRow, available / most);
  const height = headerHeight + LINEUP.headerGap + rowHeight * most;
  const top = (HEIGHT - height) / 2;

  const total = shown.length * LINEUP.columnWidth + (shown.length - 1) * LINEUP.columnGap;
  const columns = shown.map((id, index) => {
    const left = (WIDTH - total) / 2 + index * (LINEUP.columnWidth + LINEUP.columnGap);
    const header = drawHeader(teams[id], design, measure, left, top, headerHeight);
    const rowsTop = top + headerHeight + LINEUP.headerGap;
    const rows = teams[id].players.map((player, row) =>
      drawPlayer(player, teams[id], design, measure, left, rowsTop + row * rowHeight, rowHeight),
    );
    return header + rows.join('');
  });
  return screen(design, columns.join(''));
}

function drawHeader(
  team: Team,
  design: ScoreboardDesign,
  measure: TextMeasurer,
  left: number,
  top: number,
  height: number,
): string {
  const { fontFamily, colors } = design;
  const center = top + (height - LINEUP.headerBar) / 2;
  const logo = team.logo
    ? tag('image', {
        x: left,
        y: center - LINEUP.logo / 2,
        width: LINEUP.logo,
        height: LINEUP.logo,
        href: logoUrl(team.logo),
      })
    : '';
  const nameLeft = team.logo ? left + LINEUP.logo + LINEUP.inner : left;
  const name = cleanText(team.name);
  const size = fit(LINEUP.teamName, left + LINEUP.columnWidth - nameLeft, measure(name, fontFamily));
  const bar = tag('rect', {
    x: left,
    y: top + height - LINEUP.headerBar,
    width: LINEUP.columnWidth,
    height: LINEUP.headerBar,
    fill: design.useTeamColors ? team.colors.primary : colors.secondary,
  });
  const text = name ? label(name, nameLeft, center, size, fontFamily, colors.text, 'start') : '';
  return logo + text + bar;
}

function drawPlayer(
  { number, name, libero, captain }: Player,
  team: Team,
  design: ScoreboardDesign,
  measure: TextMeasurer,
  left: number,
  top: number,
  rowHeight: number,
): string {
  const { fontFamily } = design;
  const colors = design.useTeamColors ? team.colors : design.colors;
  const barHeight = rowHeight - LINEUP.rowGap;
  const center = top + barHeight / 2;
  const size = barHeight * LINEUP.text;
  const bar = tag('rect', {
    x: left,
    y: top,
    width: LINEUP.columnWidth,
    height: barHeight,
    rx: Math.min(design.radius, barHeight / 2),
    fill: colors.primary,
  });
  const numberRight = left + LINEUP.numberWidth;
  const numberText = label(String(number), numberRight, center, size, fontFamily, colors.text, 'end');

  // La «L» de líbero y la «C» de capitanía van en recuadros al final de la fila.
  const badgeSide = barHeight * 0.76;
  const badgeGap = (barHeight - badgeSide) / 2;
  let badgeLeft = left + LINEUP.columnWidth - badgeGap - badgeSide;
  let nameRight = left + LINEUP.columnWidth - LINEUP.inner;
  let badges = '';
  for (const mark of [...(libero ? ['L'] : []), ...(captain ? ['C'] : [])]) {
    badges +=
      tag('rect', {
        x: badgeLeft,
        y: center - badgeSide / 2,
        width: badgeSide,
        height: badgeSide,
        rx: Math.min(design.radius, badgeSide / 4),
        fill: design.colors.secondary,
      }) +
      label(mark, badgeLeft + badgeSide / 2, center, size, fontFamily, design.colors.background, 'middle');
    nameRight = badgeLeft - LINEUP.inner;
    badgeLeft -= badgeSide + badgeGap;
  }
  const nameLeft = numberRight + LINEUP.inner;
  const clean = cleanText(name);
  const nameSize = fit(size, nameRight - nameLeft, measure(clean, fontFamily));
  const nameText = clean ? label(clean, nameLeft, center, nameSize, fontFamily, colors.text, 'start') : '';
  return bar + numberText + nameText + badges;
}

// --- Común ---

function screen(design: ScoreboardDesign, content: string): string {
  return root(solid(design.colors.background) + content);
}

function solid(fill: Color): string {
  return tag('rect', { x: 0, y: 0, width: WIDTH, height: HEIGHT, fill });
}

function root(content: string): string {
  return tag(
    'svg',
    { xmlns: 'http://www.w3.org/2000/svg', width: WIDTH, height: HEIGHT, viewBox: `0 0 ${WIDTH} ${HEIGHT}` },
    content,
  );
}

