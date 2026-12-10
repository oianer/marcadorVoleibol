// Dibujo de la portada y la alineación: la misma imagen para la vista previa y para el vídeo (F1).
// Función pura. Usa solo lo que admite el motor, como el marcador; ver `scoreboard-svg.ts`.
import { INTRO_SIZE } from './package-format';
import { lineupTeams, type PresentationScreenKind } from './presentation';
import type { Color, MatchInfo, PerTeam, Player, ScoreboardDesign, Team, TeamId } from './project';
import { cleanText, fit, label, logoUrl, tag, type TextMeasurer } from './scoreboard-svg';

const { width: WIDTH, height: HEIGHT } = INTRO_SIZE;
/** Hasta los lados de la pantalla. */
const MARGIN = 100;
/** Alto de una línea respecto al tamaño de letra. */
const LINE = 1.3;

/** Lado de los escudos, que hay que dar ya reducidos a él: ver `withScoreboardLogos`. */
export const INTRO_LOGO_SIZE = 280;

export interface PresentationSource {
  readonly match: MatchInfo;
  /** Con los escudos reducidos. */
  readonly teams: PerTeam<Team>;
  readonly design: ScoreboardDesign;
}

export function drawPresentationScreen(
  kind: PresentationScreenKind,
  source: PresentationSource,
  measure: TextMeasurer,
): string {
  return kind === 'cover' ? drawCover(source, measure) : drawLineup(source, measure);
}

// --- Portada ---

const COVER = {
  header: 44,
  name: 104,
  teamName: 64,
  versus: 56,
  details: 48,
  note: 40,
  /** Entre bloques. */
  gap: 40,
  /** Entre el escudo y el nombre. */
  logoGap: 24,
  /** Ancho de cada equipo; queda sitio entre los dos para «vs». */
  teamWidth: 720,
  bar: 8,
} as const;

/** Un bloque de altura fija; se apilan sin huecos para lo que falta. */
interface Row {
  readonly height: number;
  draw(top: number): string;
}

/** Escudos y nombres de los equipos y, de los demás datos, solo los que estén rellenos. */
export function drawCover({ match, teams, design }: PresentationSource, measure: TextMeasurer): string {
  const { fontFamily, colors } = design;
  const width = WIDTH - 2 * MARGIN;
  const line = (text: string, size: number, color: Color, maxWidth = width, opacity?: number): Row | null => {
    const clean = cleanText(text);
    if (!clean) return null;
    const fitted = fit(size, maxWidth, measure(clean, fontFamily));
    return {
      height: size * LINE,
      draw: (top) =>
        label(clean, WIDTH / 2, top + (size * LINE) / 2, fitted, fontFamily, color, 'middle', opacity),
    };
  };
  const joined = (...texts: string[]) => texts.map(cleanText).filter(Boolean).join(' · ');

  const rows = [
    line(joined(match.competition, match.category), COVER.header, colors.secondary),
    line(match.name, COVER.name, colors.text),
    teamsRow(teams, design, measure),
    line(joined(formatDate(match.date), match.time), COVER.details, colors.text),
    line(match.venue, COVER.details, colors.text),
    line(match.note, COVER.note, colors.text, width, 0.8),
  ].filter((row) => row !== null);
  return screen(design, stack(rows, COVER.gap));
}

function teamsRow(teams: PerTeam<Team>, design: ScoreboardDesign, measure: TextMeasurer): Row {
  const { fontFamily, colors } = design;
  const nameHeight = COVER.teamName * LINE + COVER.bar;
  const anyLogo = teams.A.logo !== null || teams.B.logo !== null;
  const height = anyLogo ? INTRO_LOGO_SIZE + COVER.logoGap + nameHeight : nameHeight;
  const centers: PerTeam<number> = { A: WIDTH / 2 - 460, B: WIDTH / 2 + 460 };

  const team = (id: TeamId, top: number) => {
    const { logo, name } = teams[id];
    const x = centers[id];
    const logoImage = logo
      ? tag('image', {
          x: x - INTRO_LOGO_SIZE / 2,
          y: top,
          width: INTRO_LOGO_SIZE,
          height: INTRO_LOGO_SIZE,
          href: logoUrl(logo),
        })
      : '';
    // Sin escudo, el nombre ocupa el centro del bloque.
    const nameTop = logo ? top + INTRO_LOGO_SIZE + COVER.logoGap : top + (height - nameHeight) / 2;
    const clean = cleanText(name);
    const size = fit(COVER.teamName, COVER.teamWidth, measure(clean, fontFamily));
    const textWidth = measure(clean, fontFamily) * size;
    const center = nameTop + (COVER.teamName * LINE) / 2;
    const bar =
      design.useTeamColors && clean
        ? tag('rect', {
            x: x - textWidth / 2,
            y: nameTop + COVER.teamName * LINE,
            width: textWidth,
            height: COVER.bar,
            rx: COVER.bar / 2,
            fill: teams[id].colors.primary,
          })
        : '';
    const text = clean ? label(clean, x, center, size, fontFamily, colors.text, 'middle') : '';
    return logoImage + text + bar;
  };

  return {
    height,
    draw: (top) => {
      const versusCenter = anyLogo ? top + INTRO_LOGO_SIZE / 2 : top + (COVER.teamName * LINE) / 2;
      const versus = label('vs', WIDTH / 2, versusCenter, COVER.versus, fontFamily, colors.secondary, 'middle');
      return team('A', top) + versus + team('B', top);
    },
  };
}

const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]; // prettier-ignore

/** `2026-12-07` → `7 de diciembre de 2026`. Lo que no sea una fecha, tal cual. */
export function formatDate(date: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const month = parts && MONTHS[Number(parts[2]) - 1];
  if (!parts || !month) return date;
  return `${Number(parts[3])} de ${month} de ${parts[1]}`;
}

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
  const background = tag('rect', { x: 0, y: 0, width: WIDTH, height: HEIGHT, fill: design.colors.background });
  return tag(
    'svg',
    { xmlns: 'http://www.w3.org/2000/svg', width: WIDTH, height: HEIGHT, viewBox: `0 0 ${WIDTH} ${HEIGHT}` },
    background + content,
  );
}

/** Uno debajo de otro, centrados en vertical. */
function stack(rows: readonly Row[], gap: number): string {
  const height = rows.reduce((sum, row) => sum + row.height, 0) + gap * (rows.length - 1);
  let top = (HEIGHT - height) / 2;
  return rows
    .map((row) => {
      const drawn = row.draw(top);
      top += row.height + gap;
      return drawn;
    })
    .join('');
}
