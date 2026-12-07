// Enrutado por `#hash` (D10): la dirección dice qué proyecto y qué sección se ven.

export const SECTIONS = [
  { id: 'match', slug: 'partido', label: 'Partido' },
  { id: 'teams', slug: 'equipos', label: 'Equipos' },
  { id: 'sets', slug: 'sets', label: 'Sets' },
  { id: 'scoreboard', slug: 'marcador', label: 'Marcador' },
  { id: 'timeline', slug: 'cronologia', label: 'Cronología' },
  { id: 'design', slug: 'diseno', label: 'Diseño' },
  { id: 'export', slug: 'exportacion', label: 'Exportación' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

export type Route =
  | { readonly kind: 'home' }
  | { readonly kind: 'project'; readonly projectId: string; readonly section: SectionId };

export const HOME_HASH = '#/';

const PROJECT_HASH = /^#\/proyecto\/([^/]+)(?:\/([^/]*))?$/;

/** Lo que no se reconoce lleva al inicio; una sección desconocida, a la del partido. */
export function parseHash(hash: string): Route {
  const [, projectId, slug] = PROJECT_HASH.exec(hash) ?? [];
  if (!projectId) return { kind: 'home' };
  const section = SECTIONS.find((candidate) => candidate.slug === slug)?.id ?? 'match';
  return { kind: 'project', projectId, section };
}

export function projectHash(projectId: string, section: SectionId = 'match'): string {
  const { slug } = SECTIONS.find((candidate) => candidate.id === section)!;
  return `#/proyecto/${projectId}/${slug}`;
}
