// El marcador como parte de un `<svg>` del tamaño del vídeo: la vista previa y el reproductor.
import type { PerTeam, ScoreboardDesign, Team } from '../domain/project';
import type { Placement } from '../domain/scoreboard-placement';
import type { ScoreboardDrawing, TextMeasurer } from '../domain/scoreboard-svg';
import { withScoreboardLogos } from '../services/scoreboard-logos';
import { loadTextMeasurer } from '../services/text-measurer';

/** Lo que hace falta para dibujar un diseño. Reducir los escudos es lento: se guardan por tamaño. */
export function scoreboardAssets(teams: PerTeam<Team>) {
  const measurer = loadTextMeasurer();
  const logos = new Map<number, Promise<PerTeam<Team>>>();
  return async (
    design: ScoreboardDesign,
  ): Promise<{ measure: TextMeasurer; teams: PerTeam<Team> }> => {
    const key = design.sizes.logo * design.scale;
    let reduced = logos.get(key);
    if (!reduced) logos.set(key, (reduced = withScoreboardLogos(teams, design)));
    const [measure, withLogos] = await Promise.all([measurer, reduced]);
    return { measure, teams: withLogos };
  };
}

export function placedScoreboard(drawing: ScoreboardDrawing, place: Placement): Element {
  const parsed = new DOMParser().parseFromString(drawing.svg, 'image/svg+xml');
  const scoreboard = document.importNode(parsed.documentElement, true);
  for (const [key, value] of Object.entries(place)) scoreboard.setAttribute(key, String(value));
  return scoreboard;
}
