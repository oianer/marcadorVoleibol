// Vista previa: un fotograma a la resolución elegida con el marcador donde irá en el vídeo.
import { initialMatchState, replay } from '../domain/match-state';
import type { MatchEvent, PerTeam, Project, ScoreboardDesign, Team } from '../domain/project';
import { placeScoreboard } from '../domain/scoreboard-placement';
import {
  drawScoreboard,
  mostTimeouts,
  scoreboardState,
  type ScoreboardState,
} from '../domain/scoreboard-svg';
import { formatTime } from '../domain/video-time';
import { withScoreboardLogos } from '../services/scoreboard-logos';
import { loadTextMeasurer } from '../services/text-measurer';
import { element } from './element';
import { EVENT_LABELS } from './event-dialog';
import { field } from './field';

const RESOLUTIONS = [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
  { width: 3840, height: 2160 },
] as const;

const SVG = 'http://www.w3.org/2000/svg';

/** Los equipos y los eventos no cambian mientras se está en la pantalla de diseño. */
export function createDesignPreview(project: Project, signal: AbortSignal) {
  const { teams } = project;
  const moments = momentsOf(project);
  const markSlots = mostTimeouts(project);

  const resolution = element(
    'select',
    {},
    ...RESOLUTIONS.map(({ width, height }, index) =>
      element('option', { value: String(index) }, `${width} × ${height}`),
    ),
  );
  resolution.value = '1';
  const moment = element(
    'select',
    {},
    ...moments.map(({ label }, index) => element('option', { value: String(index) }, label)),
  );

  const frame = document.createElementNS(SVG, 'svg');
  frame.setAttribute('class', 'preview-frame');
  frame.setAttribute('role', 'img');
  frame.setAttribute('aria-label', 'Vista previa del marcador sobre el vídeo');
  const caption = element('p', { className: 'muted', role: 'status' });

  const screen = element('div', { className: 'preview-screen' });
  screen.append(frame);

  const measurer = loadTextMeasurer();
  /** Reducir los escudos es lento: se guardan por tamaño. */
  const logos = new Map<number, Promise<PerTeam<Team>>>();
  const logosFor = (design: ScoreboardDesign) => {
    const key = design.sizes.logo * design.scale;
    let reduced = logos.get(key);
    if (!reduced) logos.set(key, (reduced = withScoreboardLogos(teams, design)));
    return reduced;
  };

  let design: ScoreboardDesign;
  let draws = 0;
  const draw = async () => {
    const request = ++draws;
    try {
      const [measure, drawnTeams] = await Promise.all([measurer, logosFor(design)]);
      // Solo vale el último cambio.
      if (signal.aborted || request !== draws) return;
      const video = RESOLUTIONS[Number(resolution.value)]!;
      const { state } = moments[Number(moment.value)]!;
      const drawing = drawScoreboard(design, drawnTeams, state, measure, markSlots);
      const place = placeScoreboard(drawing, design, video);

      const parsed = new DOMParser().parseFromString(drawing.svg, 'image/svg+xml');
      const scoreboard = document.importNode(parsed.documentElement, true);
      for (const [key, value] of Object.entries(place)) scoreboard.setAttribute(key, String(value));
      frame.setAttribute('viewBox', `0 0 ${video.width} ${video.height}`);
      frame.replaceChildren(scoreboard);
      caption.textContent =
        `En un vídeo de ${video.width} × ${video.height}, el marcador ` +
        (design.visible.timeoutNotice ? 'y el hueco de su letrero miden ' : 'mide ') +
        `${place.width} × ${place.height} px y ` +
        (design.visible.timeoutNotice ? 'empiezan' : 'empieza') +
        ` en (${place.x}, ${place.y}).`;
    } catch (error) {
      console.error('No se ha podido dibujar la vista previa', error);
      caption.textContent = 'No se ha podido dibujar la vista previa.';
    }
  };

  resolution.addEventListener('change', () => void draw());
  moment.addEventListener('change', () => void draw());

  return {
    /** Sueltos, para que el fotograma pueda quedarse fijo al desplazar la página. */
    nodes: [
      element('div', { className: 'card toolbar' }, field('Resolución', resolution), field('Momento', moment)),
      screen,
      caption,
    ],
    show(next: ScoreboardDesign) {
      design = next;
      void draw();
    },
  };
}

/** El estado inicial y el que deja cada evento. */
function momentsOf(project: Project): { label: string; state: ScoreboardState }[] {
  return [
    {
      label: 'Antes del primer evento',
      state: scoreboardState(project, initialMatchState(project)),
    },
    ...replay(project).map(({ event, state, issues }) => {
      const notice = event.type === 'timeout' && issues.length === 0 ? event.team : null;
      const shown = scoreboardState(project, state, notice);
      return { label: describe(event, project.teams, shown), state: shown };
    }),
  ];
}

function describe(event: MatchEvent, teams: PerTeam<Team>, { score }: ScoreboardState): string {
  return [
    event.videoTimeMs === null ? 'Sin tiempo' : formatTime(event.videoTimeMs),
    EVENT_LABELS[event.type],
    ...('team' in event ? [teams[event.team].name] : []),
    `${score.A}-${score.B}`,
  ].join(' · ');
}
