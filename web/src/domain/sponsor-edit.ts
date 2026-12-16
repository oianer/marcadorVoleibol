// Edición de los patrocinadores y las piezas de un proyecto (S6): funciones puras que devuelven el
// proyecto cambiado. La pantalla las guarda con `store.update`.
import { addImage, editCover } from './cover-edit';
import type { Project, SponsorPiece, SponsorPieceKind } from './project';
import { createSponsorPiece, MAX_SPONSOR_PIECES, PIECE_LABELS } from './sponsor-pieces';
import type { Sponsor } from './sponsor';

/** Sin los que ya tiene (por `id`): un patrocinador no se repite en un proyecto. */
export function addProjectSponsor(project: Project, sponsor: Sponsor): Project {
  const current = project.sponsors ?? [];
  if (current.some(({ id }) => id === sponsor.id)) return project;
  return { ...project, sponsors: [...current, sponsor] };
}

/** Lo quita del proyecto y de las piezas que lo mostraban; las piezas se conservan. */
export function removeProjectSponsor(project: Project, sponsorId: string): Project {
  const sponsors = (project.sponsors ?? []).filter(({ id }) => id !== sponsorId);
  const pieces = project.sponsorPieces?.map((piece) => ({
    ...piece,
    sponsorIds: piece.sponsorIds.filter((id) => id !== sponsorId),
  })) as SponsorPiece[] | undefined;
  return { ...project, sponsors, ...(pieces && { sponsorPieces: pieces }) };
}

/** Lo mueve `by` puestos (-1, hacia el principio); no sale de la lista. */
export function moveProjectSponsor(project: Project, sponsorId: string, by: -1 | 1): Project {
  const sponsors = [...(project.sponsors ?? [])];
  const from = sponsors.findIndex(({ id }) => id === sponsorId);
  const to = from + by;
  if (from < 0 || to < 0 || to >= sponsors.length) return project;
  [sponsors[from], sponsors[to]] = [sponsors[to]!, sponsors[from]!];
  return { ...project, sponsors };
}

/** Por qué no se puede añadir una pieza de ese tipo; `null` si se puede. */
export function addPieceProblem(project: Project, kind: SponsorPieceKind): string | null {
  const pieces = project.sponsorPieces ?? [];
  if (pieces.length >= MAX_SPONSOR_PIECES) return `Como mucho, ${MAX_SPONSOR_PIECES} piezas.`;
  if (kind === 'closing' && pieces.some((piece) => piece.kind === 'closing')) {
    return `Ya hay una «${PIECE_LABELS.closing}».`;
  }
  return null;
}

/** Una pieza nueva con todos los patrocinadores del proyecto, al final de la lista. */
export function addSponsorPiece(
  project: Project,
  kind: SponsorPieceKind,
  id?: string,
): { readonly project: Project; readonly id: string } {
  if (addPieceProblem(project, kind)) return { project, id: '' };
  const piece = createSponsorPiece(kind, (project.sponsors ?? []).map(({ id: sponsorId }) => sponsorId), id);
  return { project: { ...project, sponsorPieces: [...(project.sponsorPieces ?? []), piece] }, id: piece.id };
}

/** Las opciones de una pieza de cualquier tipo, sin su tipo ni su identificador. */
export type PieceChange = {
  [Kind in SponsorPieceKind]: Partial<Omit<Extract<SponsorPiece, { kind: Kind }>, 'id' | 'kind'>>;
}[SponsorPieceKind];

/** Cambia una pieza; no puede cambiarle el tipo ni el identificador. */
export function changeSponsorPiece(project: Project, pieceId: string, change: PieceChange): Project {
  const pieces = project.sponsorPieces?.map((piece) =>
    piece.id === pieceId ? ({ ...piece, ...change, id: piece.id, kind: piece.kind } as SponsorPiece) : piece,
  );
  return pieces ? { ...project, sponsorPieces: pieces } : project;
}

/** Con una sola vez que se quite la última pieza, el proyecto vuelve a no tener ninguna. */
export function removeSponsorPiece(project: Project, pieceId: string): Project {
  const pieces = (project.sponsorPieces ?? []).filter(({ id }) => id !== pieceId);
  if (pieces.length > 0) return { ...project, sponsorPieces: pieces };
  const rest: Record<string, unknown> = { ...project };
  delete rest['sponsorPieces'];
  return rest as unknown as Project;
}

/** Pone o quita un patrocinador de una pieza. */
export function togglePieceSponsor(
  project: Project,
  pieceId: string,
  sponsorId: string,
  shown: boolean,
): Project {
  const piece = project.sponsorPieces?.find(({ id }) => id === pieceId);
  if (!piece) return project;
  const ids = piece.sponsorIds.filter((id) => id !== sponsorId);
  return changeSponsorPiece(project, pieceId, { sponsorIds: shown ? [...ids, sponsorId] : ids });
}

/**
 * Un patrocinador de la biblioteca en la portada, como imagen con su logo (cover-editor). Si el proyecto
 * no lo tenía, lo añade a los suyos.
 */
export function addSponsorToCover(
  project: Project,
  sponsor: Sponsor,
): { readonly project: Project; readonly id: string } {
  let id = '';
  const edited = editCover(project, (design) => {
    const added = addImage(design, sponsor.logo);
    id = added.id;
    return added.design;
  });
  return { project: addProjectSponsor(edited, sponsor), id };
}
