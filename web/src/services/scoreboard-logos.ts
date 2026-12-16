import type { PerTeam, ScoreboardDesign, Team, TeamLogo } from '../domain/project';
import { decodeImage } from './logo-loader';

/** Píxeles por unidad de diseño: los que hacen falta en un vídeo 4K. */
const PIXELS_PER_UNIT = 2;

/**
 * Los equipos con sus escudos al tamaño en que se ven, que es como hay que dárselos a
 * `drawScoreboard`: resvg deja dentadas las imágenes que reduce mucho, y cada estado del marcador
 * lleva dentro los escudos.
 */
export async function withScoreboardLogos(
  teams: PerTeam<Team>,
  { sizes, scale }: Pick<ScoreboardDesign, 'sizes' | 'scale'>,
): Promise<PerTeam<Team>> {
  const side = Math.max(1, Math.ceil(sizes.logo * scale * PIXELS_PER_UNIT));
  const reduced = async (team: Team) => ({ ...team, logo: team.logo && (await reduce(team.logo, side)) });
  const [A, B] = await Promise.all([reduced(teams.A), reduced(teams.B)]);
  return { A, B };
}

/** Un logo al tamaño en que se ve dentro de `box`, en unidades de diseño, y no mayor que el original. */
export function withLogoIn(
  logo: TeamLogo,
  box: { readonly width: number; readonly height: number },
): Promise<TeamLogo> {
  const factor = Math.min(box.width / logo.width, box.height / logo.height);
  const side = Math.max(logo.width, logo.height) * factor * PIXELS_PER_UNIT;
  return reduce(logo, Math.max(1, Math.ceil(side)));
}

/** El logo con `side` píxeles de lado largo como mucho. */
async function reduce(logo: TeamLogo, side: number): Promise<TeamLogo> {
  const factor = side / Math.max(logo.width, logo.height);
  if (factor >= 1) return logo;
  const target = (length: number) => Math.max(1, Math.round(length * factor));
  const width = target(logo.width);
  const height = target(logo.height);

  let image: HTMLImageElement | HTMLCanvasElement = await decodeImage(
    new Blob([logo.png], { type: 'image/png' }),
  );
  // A mitades: de una sola vez, algunos navegadores se saltan píxeles.
  while (image.width > width * 2 && image.height > height * 2) {
    image = draw(image, Math.ceil(image.width / 2), Math.ceil(image.height / 2));
  }
  const url = draw(image, width, height).toDataURL('image/png');
  const bytes = atob(url.slice(url.indexOf(',') + 1));
  return { png: Uint8Array.from(bytes, (char) => char.charCodeAt(0)), width, height };
}

function draw(image: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('El navegador no permite dibujar la imagen.');
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, width, height);
  return canvas;
}
