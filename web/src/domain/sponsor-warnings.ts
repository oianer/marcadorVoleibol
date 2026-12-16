// Avisos de solape de las piezas de patrocinio (S3): entre ellas y con el marcador. No impiden generar
// el vídeo. Función pura.
import { activeDesign } from './designs';
import { initialMatchState } from './match-state';
import { overlayStartMs } from './overlay-visibility';
import type { TimeInterval } from './presentation';
import type { Milliseconds, Project, SponsorPiece } from './project';
import { placeScoreboard, type Placement, type Size } from './scoreboard-placement';
import { drawScoreboard, scoreboardSlots, scoreboardState, type TextMeasurer } from './scoreboard-svg';
import { layeredPieces, PIECE_LABELS, pieceSponsors, sponsorAppearances } from './sponsor-pieces';
import { piecePosition, sponsorPieceSize } from './sponsor-svg';
import { scoreboardChanges } from './timeline';

export interface SponsorWarning {
  readonly pieceId: string;
  /** La pieza de debajo, o `scoreboard` si es el marcador. */
  readonly other: { readonly pieceId: string } | 'scoreboard';
  readonly message: string;
}

/**
 * Qué piezas se tapan con otras o con el marcador en una grabación de `durationMs`: solo si coinciden a
 * la vez en el tiempo y en el sitio.
 */
export function sponsorWarnings(
  project: Project,
  durationMs: Milliseconds,
  video: Size,
  measure: TextMeasurer,
): SponsorWarning[] {
  const shown = sponsorAppearances(project, durationMs).flatMap(({ piece, appearances }) => {
    const box = pieceBox(project, piece, video);
    return box && appearances.length > 0 ? [{ piece, appearances, box }] : [];
  });
  if (shown.length === 0) return [];
  const board = scoreboardBox(project, video, measure);
  const boardTime: TimeInterval = {
    fromMs: overlayStartMs(project) ?? 0,
    toMs: project.overlay.endMs ?? durationMs,
  };

  const layers = layeredPieces(shown);
  return layers.flatMap(({ piece, appearances, box }, index) => {
    const warnings: SponsorWarning[] = [];
    if (boxesOverlap(box, board) && timesOverlap(appearances, [boardTime])) {
      warnings.push({ pieceId: piece.id, other: 'scoreboard', message: 'Se solapa con el marcador' });
    }
    // Cada pareja, una sola vez: en la que queda encima.
    for (const below of layers.slice(0, index)) {
      if (!boxesOverlap(box, below.box) || !timesOverlap(appearances, below.appearances)) continue;
      warnings.push({
        pieceId: piece.id,
        other: { pieceId: below.piece.id },
        message: `Se solapa con «${PIECE_LABELS[below.piece.kind]}»`,
      });
    }
    return warnings;
  });
}

/**
 * Lo que ocupa una pieza en el vídeo, en píxeles; `null` si no va encima de la grabación o si no
 * muestra a nadie.
 */
export function pieceBox(
  project: Pick<Project, 'sponsors'>,
  piece: SponsorPiece,
  video: Size,
): Placement | null {
  const sponsors = pieceSponsors(project, piece);
  if (piece.kind === 'closing' || sponsors.length === 0) return null;
  if (piece.kind === 'ticker') {
    const height = Math.round((piece.height * Math.min(video.width, video.height)) / 1080);
    const y = piece.edge === 'top' ? 0 : video.height - height;
    return { x: 0, y, width: video.width, height };
  }
  const size = sponsorPieceSize(piece, sponsors);
  return placeScoreboard(size, { position: piecePosition(piece), scale: 1 }, video);
}

/**
 * Lo que llega a ocupar el marcador, en píxeles, sin la franja del letrero ni el sitio reservado. Crece
 * con los sets y al terminar el partido: cuentan el primer estado y el último.
 */
export function scoreboardBox(project: Project, video: Size, measure: TextMeasurer): Placement {
  const design = activeDesign(project);
  const slots = scoreboardSlots(project);
  const states = scoreboardChanges(project, overlayStartMs(project) ?? 0).flatMap(({ state }) =>
    state ? [state] : [],
  );
  const first = states[0] ?? scoreboardState(project, initialMatchState(project));
  const boxes = [first, states.at(-1) ?? first].map((state) => {
    const drawing = drawScoreboard(design, project.teams, state, measure, slots);
    const place = placeScoreboard(drawing, design, video);
    const factorX = place.width / drawing.width;
    const factorY = place.height / drawing.height;
    return {
      x: place.x + drawing.board.left * factorX,
      y: place.y + drawing.board.top * factorY,
      width: drawing.board.width * factorX,
      height: drawing.board.height * factorY,
    };
  });
  const x = Math.min(...boxes.map((box) => box.x));
  const y = Math.min(...boxes.map((box) => box.y));
  return {
    x,
    y,
    width: Math.max(...boxes.map((box) => box.x + box.width)) - x,
    height: Math.max(...boxes.map((box) => box.y + box.height)) - y,
  };
}

/** Tocarse no es solaparse. */
function boxesOverlap(a: Placement, b: Placement): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Las dos listas están en orden: se recorren a la vez. */
function timesOverlap(a: readonly TimeInterval[], b: readonly TimeInterval[]): boolean {
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const first = a[i]!;
    const second = b[j]!;
    if (first.fromMs < second.toMs && second.fromMs < first.toMs) return true;
    if (first.toMs <= second.toMs) i++;
    else j++;
  }
  return false;
}
