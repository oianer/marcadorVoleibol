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
/** Margen máximo respecto a su lado del vídeo, para que siempre quede sitio. */
const MAX_MARGIN = 0.45;

export function placeScoreboard(
  size: Size,
  { position, scale }: Pick<ScoreboardDesign, 'position' | 'scale'>,
  video: Size,
): Placement {
  const unit = Math.min(video.width, video.height) / DESIGN_SHORT_SIDE;
  const marginX = Math.min(position.marginX * unit, video.width * MAX_MARGIN);
  const marginY = Math.min(position.marginY * unit, video.height * MAX_MARGIN);
  const factor = Math.min(
    unit * scale,
    (video.width - marginX * 2) / size.width,
    (video.height - marginY * 2) / size.height,
  );
  const width = Math.max(1, round(size.width * factor));
  const height = Math.max(1, round(size.height * factor));

  const [vertical, horizontal] = position.anchor.split('-') as [VerticalAnchor, HorizontalAnchor];
  return {
    x: offset(horizontal, video.width, width, marginX),
    y: offset(vertical, video.height, height, marginY),
    width,
    height,
  };
}

function offset(
  anchor: VerticalAnchor | HorizontalAnchor,
  total: number,
  length: number,
  margin: number,
): number {
  switch (anchor) {
    case 'left':
    case 'top':
      return round(margin);
    case 'right':
    case 'bottom':
      return total - round(margin) - length;
    case 'center':
    case 'middle':
      return round((total - length) / 2);
  }
}

/** Las mitades, hacia arriba. En Python `round` no hace lo mismo; `math.floor(x + 0.5)`, sí. */
function round(value: number): number {
  return Math.floor(value + 0.5);
}
