// Vista previa: un fotograma, del vídeo del proyecto o a la resolución elegida, con el marcador
// donde irá.
import { EVENT_LABELS } from '../domain/event-labels';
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
  scoreboardSlots,
  scoreboardState,
  type ScoreboardState,
} from '../domain/scoreboard-svg';
import { formatTime } from '../domain/video-time';
import type { VideoPlayer } from '../services/video-player';
import { element } from './element';
import { row } from './field';
import { placedScoreboard, scoreboardAssets } from './scoreboard-picture';
import { createStage } from './stage';

const RESOLUTIONS = [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
  { width: 3840, height: 2160 },
] as const;

const SVG = 'http://www.w3.org/2000/svg';
/** Valor de «Resolución» para ver el marcador sobre el vídeo. */
const FRAME = 'video';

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
  player: VideoPlayer | null,
  { moving, moved }: Moves,
) {
  const { teams } = project;
  const moments = momentsOf(project);
  const slots = scoreboardSlots(project);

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
  const caption = element('p', { className: 'ios-group__footer', role: 'status' });

  const stack = element('div', { className: 'preview-stack' });
  stack.append(frame);
  const stage = createStage(stack);
  stage.showSource(project);
  const screen = element('div', { className: 'preview-screen' }, stage.node);

  const assetsFor = scoreboardAssets(teams);
  let design: ScoreboardDesign;
  let loaded: Awaited<ReturnType<typeof assetsFor>> | undefined;
  /** Dónde ha quedado el marcador, sin el hueco reservado, en píxeles del vídeo. */
  let shown: { video: Size; board: Placement } | undefined;

  const render = () => {
    if (!loaded) return;
    const onVideo = resolution.value === FRAME;
    const video = onVideo
      ? { width: player!.media.videoWidth, height: player!.media.videoHeight }
      : RESOLUTIONS[Number(resolution.value)]!;
    // El vídeo va debajo; si no, la cuadrícula.
    if (onVideo) stack.prepend(player!.media);
    else player?.media.remove();
    stack.style.aspectRatio = `${video.width} / ${video.height}`;
    stack.style.setProperty('--ratio', String(video.width / video.height));
    stack.classList.toggle('on-video', onVideo);
    const { state } = moments[Number(moment.value)]!;
    const drawing = drawScoreboard(design, loaded.teams, state, loaded.measure, slots);
    const place = placeScoreboard(drawing, design, video);
    const factorX = place.width / drawing.width;
    const factorY = place.height / drawing.height;
    const board = {
      x: place.x + drawing.board.left * factorX,
      y: place.y + drawing.board.top * factorY,
      width: drawing.board.width * factorX,
      height: drawing.board.height * factorY,
    };
    shown = { video, board };

    frame.setAttribute('viewBox', `0 0 ${video.width} ${video.height}`);
    picture.replaceChildren(placedScoreboard(drawing, place));
    for (const [key, value] of Object.entries(board)) handle.setAttribute(key, String(value));
    // Para el letrero o para los sets que aún no se ven.
    const reserves =
      drawing.board.width < drawing.width || drawing.board.height < drawing.height;
    caption.textContent =
      `En un vídeo de ${video.width} × ${video.height}, el marcador ` +
      (reserves ? 'y el hueco que reserva miden ' : 'mide ') +
      `${place.width} × ${place.height} px y ` +
      (reserves ? 'empiezan' : 'empieza') +
      ` en (${place.x}, ${place.y}).`;
  };

  let draws = 0;
  const draw = async () => {
    const request = ++draws;
    try {
      const assets = await assetsFor(design);
      // Solo vale el último cambio.
      if (signal.aborted || request !== draws) return;
      loaded = assets;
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

  // --- El fotograma del vídeo ---

  /** En cuanto se abre, se ofrece y se elige. */
  const offerFrame = () => {
    if (player?.status !== 'ready' || resolution.querySelector(`[value="${FRAME}"]`)) return;
    const { videoWidth, videoHeight } = player.media;
    const label = `Fotograma del vídeo (${videoWidth} × ${videoHeight})`;
    resolution.prepend(element('option', { value: FRAME }, label));
    resolution.value = FRAME;
    void draw();
  };
  if (player) {
    // Quieto en el momento en que estaba.
    player.media.pause();
    const unsubscribe = player.subscribe(offerFrame);
    signal.addEventListener('abort', unsubscribe);
    void player.open(project.id);
  }

  return {
    /** Sueltos, para que el fotograma pueda quedarse fijo al desplazar la página. */
    nodes: [
      element('div', { className: 'ios-list' }, row('Resolución', resolution), row('Momento', moment)),
      screen,
      caption,
    ],
    show(next: ScoreboardDesign) {
      design = next;
      drag = null;
      offerFrame();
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
