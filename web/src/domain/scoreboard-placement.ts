// Dónde va el marcador en el vídeo (D8). El renderer hace la misma cuenta: los casos en los que
// deben coincidir están en fixtures/placement.json.
import type { HorizontalAnchor, ScoreboardDesign, VerticalAnchor } from './project';

type Position = ScoreboardDesign['position'];

export interface Size {
  readonly width: number;
  readonly height: number;
}

/** En píxeles del vídeo, enteros. */
export interface Placement extends Size {
  readonly x: number;
  readonly y: number;
}

/** Lado corto del vídeo, en unidades de diseño. */
const DESIGN_SHORT_SIDE = 1080;

export function placeScoreboard(
  size: Size,
  { position, scale }: Pick<ScoreboardDesign, 'position' | 'scale'>,
  video: Size,
): Placement {
  const unit = Math.min(video.width, video.height) / DESIGN_SHORT_SIDE;
  // La posición no interviene en el tamaño.
  const factor = Math.min(unit * scale, video.width / size.width, video.height / size.height);
  const width = Math.max(1, round(size.width * factor));
  const height = Math.max(1, round(size.height * factor));

  const [vertical, horizontal] = position.anchor.split('-') as [VerticalAnchor, HorizontalAnchor];
  return {
    x: offset(horizontal, video.width, width, position.offsetX),
    y: offset(vertical, video.height, height, position.offsetY),
    width,
    height,
  };
}

/** Distancia al centro, respecto al lado del vídeo, a la que se imanta al soltar (E5). */
const CENTER_SNAP = 0.02;

/**
 * La posición que deja el marcador, sin la franja del letrero, en `board`. El anclaje es el de la
 * mitad en la que queda su centro; la distancia, en décimas.
 */
export function positionOf(board: Placement, video: Size, snap = CENTER_SNAP): Position {
  const horizontal = along(board.x, board.width, video.width, snap);
  const vertical = along(board.y, board.height, video.height, snap);
  const x = (['left', 'center', 'right'] as const)[horizontal.side];
  const y = (['top', 'middle', 'bottom'] as const)[vertical.side];
  return { anchor: `${y}-${x}`, offsetX: horizontal.percent, offsetY: vertical.percent };
}

/** `side`: 0 junto al principio, 1 centrado y 2 junto al final. */
function along(start: number, length: number, total: number, snap: number) {
  const inside = Math.max(0, Math.min(start, total - length));
  const fromCenter = inside + (length - total) / 2;
  // Un píxel de holgura: al centrar se redondea.
  if (Math.abs(fromCenter) < Math.max(snap * total, 1)) return { side: 1, percent: 0 } as const;
  const side = fromCenter < 0 ? 0 : 2;
  const distance = side === 0 ? inside : total - length - inside;
  return { side, percent: Math.round((distance / total) * 1000) / 10 } as const;
}

/**
 * La posición tras mover `board` un porcentaje del vídeo con las flechas: sin imán, que impediría
 * salir del centro, y sin tocar el otro eje.
 */
export function nudgePosition(
  position: Position,
  board: Placement,
  video: Size,
  { x, y }: { readonly x: number; readonly y: number },
): Position {
  const moved = positionOf(
    { ...board, x: board.x + (video.width * x) / 100, y: board.y + (video.height * y) / 100 },
    video,
    0,
  );
  const [vertical, horizontal] = position.anchor.split('-') as [VerticalAnchor, HorizontalAnchor];
  const [toVertical, toHorizontal] = moved.anchor.split('-') as [VerticalAnchor, HorizontalAnchor];
  return {
    anchor: `${y ? toVertical : vertical}-${x ? toHorizontal : horizontal}`,
    offsetX: x ? moved.offsetX : position.offsetX,
    offsetY: y ? moved.offsetY : position.offsetY,
  };
}

function offset(
  anchor: VerticalAnchor | HorizontalAnchor,
  total: number,
  length: number,
  percent: number,
): number {
  const free = total - length;
  // Si se saldría, se queda pegado al borde contrario.
  const distance = Math.min(round((total * percent) / 100), free);
  switch (anchor) {
    case 'left':
    case 'top':
      return distance;
    case 'right':
    case 'bottom':
      return free - distance;
    case 'center':
    case 'middle':
      return round(free / 2);
  }
}

/** Las mitades, hacia arriba. En Python `round` no hace lo mismo; `math.floor(x + 0.5)`, sí. */
function round(value: number): number {
  return Math.floor(value + 0.5);
}
