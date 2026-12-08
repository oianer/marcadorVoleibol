// Vista previa: un fotograma a la resolución elegida con el marcador donde irá en el vídeo.
import { initialMatchState, replay } from '../domain/match-state';
import type { MatchEvent, PerTeam, Project, ScoreboardDesign, Team } from '../domain/project';
import {
  nudgePosition,
  placeScoreboard,
  positionOf,
  type Placement,
  type Size,
} from '../domain/scoreboard-placement';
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

const ARROWS: Readonly<Record<string, readonly [x: number, y: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
/** Píxeles de pantalla a partir de los que pulsar es arrastrar. */
const DRAG_THRESHOLD = 3;

type Position = ScoreboardDesign['position'];

interface Moves {
  /** Mientras se arrastra: todavía no se guarda. */
  readonly moving: (position: Position) => void;
  /** Al soltar o con una flecha. */
  readonly moved: (position: Position) => void;
}

/** Los equipos y los eventos no cambian mientras se está en la pantalla de diseño. */
export function createDesignPreview(
  project: Project,
  signal: AbortSignal,
  { moving, moved }: Moves,
) {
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
  frame.setAttribute('role', 'group');
  frame.setAttribute('aria-label', 'Vista previa del marcador sobre el vídeo');
  const picture = document.createElementNS(SVG, 'g');
  /** Encima del marcador: se puede agarrar y enfocar, y no se sustituye al redibujar. */
  const handle = document.createElementNS(SVG, 'rect');
  handle.setAttribute('class', 'preview-handle');
  handle.setAttribute('tabindex', '0');
  handle.setAttribute('role', 'button');
  handle.setAttribute(
    'aria-label',
    'Mover el marcador: arrástralo o usa las flechas; con Mayús, a saltos mayores',
  );
  frame.append(picture, handle);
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
  let loaded: { measure: Awaited<typeof measurer>; teams: PerTeam<Team> } | undefined;
  /** Dónde ha quedado el marcador, sin la franja del letrero, en píxeles del vídeo. */
  let shown: { video: Size; board: Placement } | undefined;

  const render = () => {
    if (!loaded) return;
    const video = RESOLUTIONS[Number(resolution.value)]!;
    const { state } = moments[Number(moment.value)]!;
    const drawing = drawScoreboard(design, loaded.teams, state, loaded.measure, markSlots);
    const place = placeScoreboard(drawing, design, video);
    const factor = place.height / drawing.height;
    const board = {
      x: place.x,
      y: place.y + drawing.board.top * factor,
      width: place.width,
      height: drawing.board.height * factor,
    };
    shown = { video, board };

    const parsed = new DOMParser().parseFromString(drawing.svg, 'image/svg+xml');
    const scoreboard = document.importNode(parsed.documentElement, true);
    for (const [key, value] of Object.entries(place)) scoreboard.setAttribute(key, String(value));
    frame.setAttribute('viewBox', `0 0 ${video.width} ${video.height}`);
    picture.replaceChildren(scoreboard);
    for (const [key, value] of Object.entries(board)) handle.setAttribute(key, String(value));
    caption.textContent =
      `En un vídeo de ${video.width} × ${video.height}, el marcador ` +
      (design.visible.timeoutNotice ? 'y el hueco de su letrero miden ' : 'mide ') +
      `${place.width} × ${place.height} px y ` +
      (design.visible.timeoutNotice ? 'empiezan' : 'empieza') +
      ` en (${place.x}, ${place.y}).`;
  };

  let draws = 0;
  const draw = async () => {
    const request = ++draws;
    try {
      const [measure, teams] = await Promise.all([measurer, logosFor(design)]);
      // Solo vale el último cambio.
      if (signal.aborted || request !== draws) return;
      loaded = { measure, teams };
      render();
    } catch (error) {
      console.error('No se ha podido dibujar la vista previa', error);
      caption.textContent = 'No se ha podido dibujar la vista previa.';
    }
  };

  // --- Mover el marcador (E5) ---

  const moveTo = (position: Position) => {
    design = { ...design, position };
    render();
  };

  let drag: {
    readonly pointerId: number;
    readonly from: { readonly x: number; readonly y: number };
    readonly origin: Position;
    readonly video: Size;
    readonly board: Placement;
    /** Píxeles del vídeo por píxel de pantalla. */
    readonly scale: number;
    moved: boolean;
  } | null = null;

  const cancelDrag = () => {
    if (!drag) return;
    const { origin } = drag;
    drag = null;
    moveTo(origin);
    moving(origin);
  };

  handle.addEventListener('pointerdown', (event) => {
    if (!shown || drag || event.button !== 0) return;
    event.preventDefault();
    handle.focus({ preventScroll: true });
    handle.setPointerCapture(event.pointerId);
    drag = {
      pointerId: event.pointerId,
      from: { x: event.clientX, y: event.clientY },
      origin: design.position,
      ...shown,
      scale: shown.video.width / frame.getBoundingClientRect().width,
      moved: false,
    };
  });
  handle.addEventListener('pointermove', (event) => {
    if (drag?.pointerId !== event.pointerId) return;
    const x = event.clientX - drag.from.x;
    const y = event.clientY - drag.from.y;
    if (!drag.moved && Math.hypot(x, y) < DRAG_THRESHOLD) return;
    drag.moved = true;
    const { board, video, scale } = drag;
    const position = positionOf(
      { ...board, x: board.x + x * scale, y: board.y + y * scale },
      video,
    );
    moveTo(position);
    moving(position);
  });
  handle.addEventListener('pointerup', (event) => {
    if (drag?.pointerId !== event.pointerId) return;
    const dropped = drag.moved;
    drag = null;
    if (dropped) moved(design.position);
  });
  handle.addEventListener('pointercancel', cancelDrag);
  handle.addEventListener('lostpointercapture', cancelDrag);
  // Que al arrastrar con el dedo no se desplace la página.
  handle.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });

  handle.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') return cancelDrag();
    const arrow = ARROWS[event.key];
    if (!arrow || !shown || drag || event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    const step = event.shiftKey ? 5 : 0.5;
    const position = nudgePosition(design.position, shown.board, shown.video, {
      x: arrow[0] * step,
      y: arrow[1] * step,
    });
    moveTo(position);
    moved(position);
  });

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
      drag = null;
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
