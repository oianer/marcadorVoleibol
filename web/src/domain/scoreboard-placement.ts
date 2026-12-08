// Dónde va el marcador en el vídeo (D8). El renderer hace la misma cuenta: los casos en los que
// deben coincidir están en fixtures/placement.json.
import type { HorizontalAnchor, ScoreboardDesign, VerticalAnchor } from './project';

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
