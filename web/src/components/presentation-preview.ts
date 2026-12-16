// Vista previa de la portada y la alineación: el mismo dibujo que va en el vídeo (F1).
import { activeDesign } from '../domain/designs';
import { lineupTeams, type PresentationScreenKind } from '../domain/presentation';
import { drawPresentationScreen, INTRO_LOGO_SIZE } from '../domain/presentation-svg';
import type { PerTeam, Project, Team } from '../domain/project';
import type { VideoPlayer } from '../services/video-player';
import type { ProjectStore } from '../services/project-store';
import type { SponsorStore } from '../services/sponsor-store';
import { withScoreboardLogos } from '../services/scoreboard-logos';
import { loadTextMeasurer } from '../services/text-measurer';
import { createCoverEditor } from './cover-editor';
import { element } from './element';
import { segmented, segmentedRow } from './field';
import { createStage } from './stage';

const KINDS: readonly { kind: PresentationScreenKind; label: string }[] = [
  { kind: 'cover', label: 'Portada' },
  { kind: 'lineup', label: 'Alineación' },
];

/**
 * Lo que se ve de una pantalla de la presentación. `refresh` la redibuja con el proyecto actual;
 * se llama tras cada cambio de datos. Reducir los escudos es lento, así que se guardan mientras
 * los equipos no cambien. La portada se puede editar ahí mismo (`createCoverEditor`).
 */
export function createPresentationPreview(
  store: ProjectStore,
  signal: AbortSignal,
  player: VideoPlayer | null,
  sponsors: SponsorStore | null = null,
) {
  const project = () => store.state.project!;
  const measurer = loadTextMeasurer();
  let logos: { teams: PerTeam<Team>; reduced: Promise<PerTeam<Team>> } | undefined;
  const reducedLogos = (teams: PerTeam<Team>, design: Project['designs'][number]) => {
    if (logos?.teams !== teams) {
      const reduced = withScoreboardLogos(teams, {
        sizes: { ...design.sizes, logo: INTRO_LOGO_SIZE },
        scale: 1,
      });
      logos = { teams, reduced };
    }
    return logos.reduced;
  };

  const screen = segmented(
    'Vista previa',
    'presentation-preview',
    KINDS.map(({ kind, label }) => [kind, label] as const),
    'cover',
  );
  const picture = element('div', {
    className: 'intro-preview',
    role: 'img',
    ariaLabel: 'Vista previa de la pantalla',
  });
  const stage = createStage(picture);
  const cover = createCoverEditor(store, signal, player, async (current) => {
    const [measure, teams] = await Promise.all([measurer, reducedLogos(current.teams, activeDesign(current))]);
    return { measure, teams };
  }, sponsors);
  const message = element('p', { className: 'muted', role: 'status' });
  const error = element('p', { className: 'error', role: 'alert' });

  /** Solo cuenta lo último que se ha pedido: un dibujo lento no debe pisar lo posterior. */
  let requests = 0;
  const refresh = async () => {
    const request = ++requests;
    const current = project();
    const kind = screen.value;
    const design = activeDesign(current);
    const editing = kind === 'cover';
    cover.node.hidden = !editing;
    stage.node.hidden = editing;
    if (editing) {
      picture.replaceChildren();
      message.textContent = '';
      error.textContent = '';
      cover.refresh();
      return;
    }
    stage.showSource(current);
    picture.style.background = design.colors.background;
    if (kind === 'lineup' && lineupTeams(current).length === 0) {
      picture.replaceChildren();
      message.textContent = 'Ningún equipo tiene alineación. Añádela en Equipos.';
      error.textContent = '';
      return;
    }
    try {
      const [measure, teams] = await Promise.all([measurer, reducedLogos(current.teams, design)]);
      if (signal.aborted || request !== requests) return;
      const source = { match: current.match, teams, design };
      const svg = drawPresentationScreen(kind, source, measure);
      const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
      parsed.setAttribute('width', '100%');
      parsed.setAttribute('height', '100%');
      picture.replaceChildren(document.importNode(parsed, true));
      message.textContent = '';
      error.textContent = '';
    } catch (cause) {
      if (signal.aborted || request !== requests) return;
      console.error('No se ha podido dibujar la vista previa de la presentación.', cause);
      picture.replaceChildren();
      message.textContent = '';
      error.textContent = 'No se ha podido dibujar la vista previa.';
    }
  };
  screen.node.addEventListener('change', () => void refresh());

  const node = element(
    'div',
    { className: 'intro-preview-box' },
    element('div', { className: 'ios-list' }, segmentedRow('Vista previa', screen)),
    stage.node,
    cover.node,
    message,
    error,
  );
  void refresh();
  return { node, refresh: () => void refresh() };
}
