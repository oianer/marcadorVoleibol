// Paquete ZIP de un proyecto (D7). Documentado en docs/formato-proyecto.md.
import { APP_NAME, APP_VERSION } from '../domain/app-info';
import { activeDesign } from '../domain/designs';
import { initialMatchState } from '../domain/match-state';
import {
  INTRO_LOGO_SIZE,
  drawPresentationScreen,
} from '../domain/presentation-svg';
import { COVER_FADE_MS, coverOver, shownScreens } from '../domain/presentation';
import {
  coverImageFile,
  LOGO_FILES,
  packageVersion,
  type CoverDesignFile,
  type ProjectFile,
  type ScoreboardFile,
  type TeamFile,
  type IntroFile,
  type LayerFile,
  type TimelineFile,
  type TimelineState,
  type VersionFile,
} from '../domain/package-format';
import type {
  CoverDesign,
  PerTeam,
  Presentation,
  Project,
  ScoreboardDesign,
  Team,
  TeamId,
} from '../domain/project';
import { drawScoreboard, scoreboardSlots, scoreboardState, type TextMeasurer } from '../domain/scoreboard-svg';
import { scoreboardChanges, timelineProblems } from '../domain/timeline';
import { withScoreboardLogos } from '../services/scoreboard-logos';
import { createZip, type ZipFile } from './zip-writer';

export interface ExportOptions {
  readonly measure: TextMeasurer;
  readonly now?: Date;
  /** La de la aplicación, salvo en las pruebas de los paquetes de `fixtures/`, que no deben cambiar con cada versión. */
  readonly version?: string;
  /** Prepara los escudos para el marcador. */
  readonly reduceLogos?: (
    teams: PerTeam<Team>,
    design: ScoreboardDesign,
  ) => Promise<PerTeam<Team>>;
}

/**
 * Exporta también los proyectos incompletos, marcados como no aptos para vídeo: antes de llamar,
 * hay que avisar de los `timelineProblems`.
 */
export async function exportProject(project: Project, options: ExportOptions): Promise<Blob> {
  return createZip(await packageFiles(project, options));
}

export async function packageFiles(
  project: Project,
  { measure, now = new Date(), reduceLogos = withScoreboardLogos, version = APP_VERSION }: ExportOptions,
): Promise<ZipFile[]> {
  const design = activeDesign(project);
  const scoreboard: ScoreboardFile = { designs: project.designs };
  const versionFile: VersionFile = {
    schema_version: packageVersion(project),
    application: APP_NAME,
    version,
    createdAt: now.toISOString(),
  };
  const projectFile = json('project.json', toProjectFile(project));
  const scoreboardFile = json('design/scoreboard.json', scoreboard);

  const problems = timelineProblems(project);
  const renderable = problems.length === 0;
  const teams = await reduceLogos(project.teams, design);
  const { size, states, frames } = drawOverlay(project, teams, renderable, measure);
  const introTeams = await reduceLogos(project.teams, {
    ...design,
    sizes: { ...design.sizes, logo: INTRO_LOGO_SIZE },
    scale: 1,
  });
  const intro = drawIntro(project, introTeams, renderable, measure);
  const timeline: TimelineFile = {
    renderable,
    problems,
    size,
    position: design.position,
    scale: design.scale,
    states,
    endMs: project.overlay.endMs,
    intro: intro.file,
    // Solo si hay: los paquetes sin portada encima no cambian.
    ...(intro.layers.length > 0 && { layers: intro.layers }),
    sources: {
      'project.json': await sha256(projectFile.bytes),
      'design/scoreboard.json': await sha256(scoreboardFile.bytes),
    },
  };

  return [
    json('metadata/version.json', versionFile),
    projectFile,
    scoreboardFile,
    ...logoFiles(project.teams),
    ...coverImageFiles(project),
    json('overlay/timeline.json', timeline),
    ...frames,
    ...intro.screens,
    ...intro.layerFrames,
  ];
}

/** Nombre para el archivo, válido en Windows: `2026-12-07 Final.zip`. */
export function exportFileName({ match }: Pick<Project, 'match'>): string {
  const name = `${match.date} ${match.name}`
    .replace(/[<>:"/\\|?*\p{Cc}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  // Por caracteres completos, para no partir un emoji.
  const short = [...name].slice(0, 80).join('').trim();
  return `${short || 'partido'}.zip`;
}

export function toProjectFile(project: Project): ProjectFile {
  const { id, createdAt, updatedAt, match, teams, rules } = project;
  const { initialState, events, overlay, activeDesignId } = project;
  return {
    id,
    createdAt,
    updatedAt,
    match,
    teams: { A: toTeamFile(teams.A, 'A'), B: toTeamFile(teams.B, 'B') },
    rules,
    initialState,
    events,
    overlay,
    activeDesignId,
    presentation: toPresentationFile(project.presentation),
    ...(project.liveSource && { liveSource: project.liveSource }),
  };
}

function toPresentationFile({ cover, lineup }: Presentation): ProjectFile['presentation'] {
  const { design, ...screen } = cover;
  return { cover: design ? { ...screen, design: toCoverDesignFile(design) } : screen, lineup };
}

function toCoverDesignFile(design: CoverDesign): CoverDesignFile {
  const images = Object.entries(design.images).map(([id, { width, height }]) => [
    id,
    { file: coverImageFile(id), width, height },
  ]);
  return { ...design, images: Object.fromEntries(images) };
}

/** Las imágenes de la portada (P2). */
function coverImageFiles({ presentation }: Pick<Project, 'presentation'>): ZipFile[] {
  const images = presentation.cover.design?.images ?? {};
  return Object.entries(images).map(([id, { png }]) => ({ name: coverImageFile(id), bytes: png }));
}

function toTeamFile(team: Team, id: TeamId): TeamFile {
  const { logo } = team;
  return {
    ...team,
    logo: logo && { file: LOGO_FILES[id], width: logo.width, height: logo.height },
  };
}

function logoFiles(teams: PerTeam<Team>): ZipFile[] {
  return (['A', 'B'] as const).flatMap((id) => {
    const { logo } = teams[id];
    return logo ? [{ name: LOGO_FILES[id], bytes: logo.png }] : [];
  });
}

/** Una imagen por marcador distinto. Si no es apto para vídeo, ninguna. */
function drawOverlay(
  project: Project,
  teams: PerTeam<Team>,
  renderable: boolean,
  measure: TextMeasurer,
): { size: TimelineFile['size']; states: TimelineState[]; frames: ZipFile[] } {
  const design = activeDesign(project);
  const initial = scoreboardState(project, initialMatchState(project));
  const slots = scoreboardSlots(project);
  const { width, height } = drawScoreboard(design, teams, initial, measure, slots);

  const names = new Map<string, string>();
  const states: TimelineState[] = [];
  for (const { fromMs, state } of renderable ? scoreboardChanges(project) : []) {
    if (!state) {
      states.push({ fromMs, frame: null });
      continue;
    }
    const { svg } = drawScoreboard(design, teams, state, measure, slots);
    const number = String(names.size + 1).padStart(4, '0');
    const frame = names.get(svg) ?? `overlay/frames/${number}.svg`;
    names.set(svg, frame);
    if (states.at(-1)?.frame !== frame) states.push({ fromMs, frame });
  }
  const frames = [...names].map(([svg, name]) => ({ name, bytes: encode(svg) }));
  return { size: { width, height }, states, frames };
}

/**
 * Las pantallas de la presentación que se ven: antes de la grabación o, la portada, encima (P4). Si no
 * es apto para vídeo, ninguna, como el marcador.
 */
function drawIntro(
  project: Project,
  teams: PerTeam<Team>,
  renderable: boolean,
  measure: TextMeasurer,
): { file: IntroFile; screens: ZipFile[]; layers: LayerFile[]; layerFrames: ZipFile[] } {
  const design = activeDesign(project);
  const cover = project.presentation.cover.design;
  const source = { match: project.match, teams, design, ...(cover && { cover }) };
  const shown = renderable ? shownScreens(project) : [];
  const screens = shown.map(({ kind }, index) => ({
    name: `overlay/intro/${String(index + 1).padStart(4, '0')}.svg`,
    bytes: encode(drawPresentationScreen(kind, source, measure)),
  }));
  const over = renderable ? coverOver(project) : null;
  const layerFrames = over
    ? [{ name: 'overlay/layers/0001.svg', bytes: encode(drawPresentationScreen('cover', source, measure)) }]
    : [];
  const transparent = cover?.background.kind === 'transparent';
  return {
    file: {
      background: design.colors.background,
      screens: shown.map(({ kind, durationMs }, index) => ({
        frame: screens[index]!.name,
        durationMs,
        // Sin fondo: deja ver el primer fotograma (P3).
        ...(kind === 'cover' && transparent && { transparent: true as const }),
      })),
    },
    screens,
    layers: over
      ? [{ frame: layerFrames[0]!.name, fromMs: over.fromMs, toMs: over.toMs, fadeMs: COVER_FADE_MS }]
      : [],
    layerFrames,
  };
}

function json(name: string, content: object): ZipFile {
  return { name, bytes: encode(`${JSON.stringify(content, null, 2)}\n`) };
}

function encode(text: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(text);
}

async function sha256(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
