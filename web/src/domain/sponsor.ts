// Biblioteca de patrocinadores (S1 de `patrocinadores-en-el-video`): reglas de los datos, sin
// acceso al navegador.
import type { Project, TeamLogo } from './project';

export const SPONSOR_NAME_MAX = 60;
export const SPONSOR_SLOGAN_MAX = 80;

/** Un patrocinador de la biblioteca. Los proyectos guardan una copia con su `id` y `updatedAt`. */
export interface Sponsor {
  readonly id: string;
  readonly name: string;
  /** Vacío si no tiene. */
  readonly slogan: string;
  readonly logo: TeamLogo;
  readonly updatedAt: string;
}

export type SponsorTextResult =
  | { readonly ok: true; readonly name: string; readonly slogan: string }
  | { readonly ok: false; readonly error: string };

/** Nombre y lema ya recortados; explica por qué no valen. */
export function checkSponsorText(name: string, slogan: string): SponsorTextResult {
  const cleanName = name.trim();
  const cleanSlogan = slogan.trim();
  if (cleanName === '') return { ok: false, error: 'Escribe el nombre del patrocinador.' };
  if (cleanName.length > SPONSOR_NAME_MAX) {
    return { ok: false, error: `El nombre admite hasta ${SPONSOR_NAME_MAX} caracteres.` };
  }
  if (cleanSlogan.length > SPONSOR_SLOGAN_MAX) {
    return { ok: false, error: `El lema admite hasta ${SPONSOR_SLOGAN_MAX} caracteres.` };
  }
  return { ok: true, name: cleanName, slogan: cleanSlogan };
}

/** Dos nombres son el mismo aunque cambien las mayúsculas, los acentos o los espacios sobrantes. */
export function sameSponsorName(a: string, b: string): boolean {
  return nameKey(a) === nameKey(b);
}

function nameKey(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** Los identificadores van en nombres de archivo del ZIP: solo minúsculas, cifras y guiones. */
export function isSponsorId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-z0-9-]{1,64}$/.test(id);
}

/** Cuántos proyectos tienen una copia del patrocinador. */
export function projectsUsing(
  sponsorId: string,
  projects: readonly Pick<Project, 'sponsors'>[],
): number {
  return projects.filter(({ sponsors }) => sponsors?.some(({ id }) => id === sponsorId)).length;
}

/** Los de un proyecto que no están en la biblioteca, para ofrecer añadirlos. */
export function missingFromLibrary(
  { sponsors = [] }: Pick<Project, 'sponsors'>,
  library: readonly Sponsor[],
): Sponsor[] {
  const known = new Set(library.map(({ id }) => id));
  return sponsors.filter(({ id }) => !known.has(id));
}

/** Los de un proyecto que se han cambiado después en la biblioteca, ya como están en ella. */
export function newerInLibrary(
  { sponsors = [] }: Pick<Project, 'sponsors'>,
  library: readonly Sponsor[],
): Sponsor[] {
  return sponsors.flatMap((sponsor) => {
    const current = library.find(({ id }) => id === sponsor.id);
    return current && Date.parse(current.updatedAt) > Date.parse(sponsor.updatedAt) ? [current] : [];
  });
}

/** «Actualizar desde la biblioteca»: el mismo proyecto si no hay nada más reciente. */
export function updateFromLibrary(project: Project, library: readonly Sponsor[]): Project {
  const newer = new Map(newerInLibrary(project, library).map((sponsor) => [sponsor.id, sponsor]));
  if (!project.sponsors || newer.size === 0) return project;
  return { ...project, sponsors: project.sponsors.map((sponsor) => newer.get(sponsor.id) ?? sponsor) };
}

/** En la biblioteca: por nombre, sin distinguir mayúsculas. */
export function sortSponsors(sponsors: readonly Sponsor[]): Sponsor[] {
  return [...sponsors].sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));
}
