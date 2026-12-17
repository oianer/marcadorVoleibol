// Enrutado por `#hash` (D10): la dirección dice qué proyecto y qué sección se ven.
import { isEditKey } from '../domain/live-cloud';

export const SECTIONS = [
  { id: 'match', slug: 'partido', label: 'Partido' },
  { id: 'teams', slug: 'equipos', label: 'Equipos' },
  { id: 'scoreboard', slug: 'marcador', label: 'Marcador' },
  { id: 'timeline', slug: 'cronologia', label: 'Cronología' },
  { id: 'design', slug: 'diseno', label: 'Diseño' },
  { id: 'sponsors', slug: 'patrocinadores', label: 'Patrocinadores' },
  { id: 'video', slug: 'video', label: 'Vídeo' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

export type Route =
  | { readonly kind: 'home' }
  /** Partidos ya disputados: proyectos nuevos, importados o guardados. */
  | { readonly kind: 'disputed' }
  /** La biblioteca de patrocinadores, aparte de los proyectos (S6 de `patrocinadores-en-el-video`). */
  | { readonly kind: 'sponsors' }
  /** Formulario para empezar a anotar un partido en directo (L1). */
  | { readonly kind: 'live-new' }
  /**
   * Pantalla de anotar. Con `editKey`, es el enlace de edición: si este dispositivo no anota el
   * partido, se ofrece tomar el control (L4).
   */
  | { readonly kind: 'live'; readonly matchId: string; readonly editKey: string | null }
  /** Seguir un partido por su código de lectura. */
  | { readonly kind: 'follow'; readonly code: string }
  /** Estadísticas de un partido anotado en este dispositivo. */
  | { readonly kind: 'live-stats'; readonly matchId: string }
  /** Estadísticas de un partido seguido por su código. */
  | { readonly kind: 'follow-stats'; readonly code: string }
  | {
      readonly kind: 'project';
      readonly projectId: string;
      readonly section: SectionId;
      /** En la cronología, solo los eventos con un tiempo que impide generar el vídeo. */
      readonly timeProblems: boolean;
    };

export type ProjectRoute = Extract<Route, { kind: 'project' }>;

const TIME_PROBLEMS_QUERY = '?problemas';

export const HOME_HASH = '#/';
export const DISPUTED_HASH = '#/disputado';
export const SPONSORS_HASH = '#/patrocinadores';

const PROJECT_HASH = /^#\/proyecto\/([^/?]+)(?:\/([^/?]*))?(\?.*)?$/;
const DISPUTED_PATTERN = /^#\/disputado\/?(?:\?.*)?$/;
const SPONSORS_PATTERN = /^#\/patrocinadores\/?(?:\?.*)?$/;
const LIVE_NEW_PATTERN = /^#\/anotar\/?(?:\?.*)?$/;
// Tras `?` puede ir el secreto de edición (`?k=…`).
const LIVE_PATTERN = /^#\/anotar\/([^/?]+)\/?(\?.*)?$/;
const FOLLOW_PATTERN = /^#\/ver\/([^/?]+)\/?(?:\?.*)?$/;
const LIVE_STATS_PATTERN = /^#\/anotar\/([^/?]+)\/estadisticas\/?(?:\?.*)?$/;
const FOLLOW_STATS_PATTERN = /^#\/ver\/([^/?]+)\/estadisticas\/?(?:\?.*)?$/;

/**
 * Lo que no se reconoce lleva al inicio; una sección desconocida, a la del partido. También la
 * antigua «Sets» (`#/proyecto/<id>/sets`), repartida entre «Partido» y «Marcador» (D8).
 */
export function parseHash(hash: string): Route {
  if (DISPUTED_PATTERN.test(hash)) return { kind: 'disputed' };
  if (SPONSORS_PATTERN.test(hash)) return { kind: 'sponsors' };
  if (LIVE_NEW_PATTERN.test(hash)) return { kind: 'live-new' };
  const statsMatchId = LIVE_STATS_PATTERN.exec(hash)?.[1];
  if (statsMatchId) return { kind: 'live-stats', matchId: statsMatchId };
  const statsCode = FOLLOW_STATS_PATTERN.exec(hash)?.[1];
  if (statsCode) return { kind: 'follow-stats', code: statsCode };
  const [, liveId, liveQuery] = LIVE_PATTERN.exec(hash) ?? [];
  if (liveId) {
    const editKey = new URLSearchParams(liveQuery ?? '').get('k');
    return { kind: 'live', matchId: liveId, editKey: editKey && isEditKey(editKey) ? editKey : null };
  }
  const code = FOLLOW_PATTERN.exec(hash)?.[1];
  if (code) return { kind: 'follow', code: code };
  const [, projectId, slug, query] = PROJECT_HASH.exec(hash) ?? [];
  if (!projectId) return { kind: 'home' };
  const section = SECTIONS.find((candidate) => candidate.slug === slug)?.id ?? 'match';
  return { kind: 'project', projectId, section, timeProblems: query === TIME_PROBLEMS_QUERY };
}

export const LIVE_NEW_HASH = '#/anotar';

/** Con `editKey`, el enlace de edición, que se pasa a quien toma el relevo. */
export function liveHash(matchId: string, editKey?: string): string {
  return `#/anotar/${matchId}` + (editKey ? `?k=${editKey}` : '');
}

export function followHash(code: string): string {
  return `#/ver/${code}`;
}

export function liveStatsHash(matchId: string): string {
  return `#/anotar/${matchId}/estadisticas`;
}

export function followStatsHash(code: string): string {
  return `#/ver/${code}/estadisticas`;
}

export function projectHash(projectId: string, section: SectionId = 'match'): string {
  const { slug } = SECTIONS.find((candidate) => candidate.id === section)!;
  return `#/proyecto/${projectId}/${slug}`;
}

/** La cronología con solo los eventos que impiden generar el vídeo. */
export function timeProblemsHash(projectId: string): string {
  return projectHash(projectId, 'timeline') + TIME_PROBLEMS_QUERY;
}
