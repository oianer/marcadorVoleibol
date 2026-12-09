// Enrutado por `#hash` (D10): la dirección dice qué proyecto y qué sección se ven.

export const SECTIONS = [
  { id: 'match', slug: 'partido', label: 'Partido' },
  { id: 'teams', slug: 'equipos', label: 'Equipos' },
  { id: 'sets', slug: 'sets', label: 'Sets' },
  { id: 'scoreboard', slug: 'marcador', label: 'Marcador' },
  { id: 'timeline', slug: 'cronologia', label: 'Cronología' },
  { id: 'design', slug: 'diseno', label: 'Diseño' },
  { id: 'video', slug: 'video', label: 'Vídeo' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

export type Route =
  | { readonly kind: 'home' }
  /** Formulario para empezar a anotar un partido en directo (L1). */
  | { readonly kind: 'live-new' }
  /** Pantalla de anotar el partido guardado en este dispositivo. */
  | { readonly kind: 'live'; readonly matchId: string }
  /** Seguir un partido por su código de lectura. */
  | { readonly kind: 'follow'; readonly code: string }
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

const PROJECT_HASH = /^#\/proyecto\/([^/?]+)(?:\/([^/?]*))?(\?.*)?$/;
const LIVE_NEW_PATTERN = /^#\/anotar\/?(?:\?.*)?$/;
// Tras `?` puede ir el secreto de edición (`?k=…`), que solo usa el envío a la nube.
const LIVE_PATTERN = /^#\/anotar\/([^/?]+)\/?(?:\?.*)?$/;
const FOLLOW_PATTERN = /^#\/ver\/([^/?]+)\/?(?:\?.*)?$/;

/** Lo que no se reconoce lleva al inicio; una sección desconocida, a la del partido. */
export function parseHash(hash: string): Route {
  if (LIVE_NEW_PATTERN.test(hash)) return { kind: 'live-new' };
  const liveId = LIVE_PATTERN.exec(hash)?.[1];
  if (liveId) return { kind: 'live', matchId: liveId };
  const code = FOLLOW_PATTERN.exec(hash)?.[1];
  if (code) return { kind: 'follow', code: code };
  const [, projectId, slug, query] = PROJECT_HASH.exec(hash) ?? [];
  if (!projectId) return { kind: 'home' };
  const section = SECTIONS.find((candidate) => candidate.slug === slug)?.id ?? 'match';
  return { kind: 'project', projectId, section, timeProblems: query === TIME_PROBLEMS_QUERY };
}

export const LIVE_NEW_HASH = '#/anotar';

export function liveHash(matchId: string): string {
  return `#/anotar/${matchId}`;
}

export function followHash(code: string): string {
  return `#/ver/${code}`;
}

export function projectHash(projectId: string, section: SectionId = 'match'): string {
  const { slug } = SECTIONS.find((candidate) => candidate.id === section)!;
  return `#/proyecto/${projectId}/${slug}`;
}

/** La cronología con solo los eventos que impiden generar el vídeo. */
export function timeProblemsHash(projectId: string): string {
  return projectHash(projectId, 'timeline') + TIME_PROBLEMS_QUERY;
}
