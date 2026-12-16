import { describe, expect, it } from 'vitest';
import { createProject } from './create-project';
import { coverDesignOf } from './cover-edit';
import type { Project } from './project';
import {
  addPieceProblem,
  addProjectSponsor,
  addSponsorPiece,
  addSponsorToCover,
  changeSponsorPiece,
  moveProjectSponsor,
  removeProjectSponsor,
  removeSponsorPiece,
  togglePieceSponsor,
} from './sponsor-edit';
import { MAX_SPONSOR_PIECES, sponsorPiecesProblem } from './sponsor-pieces';
import { sampleSponsor } from './sponsor.testing';

const goxua = sampleSponsor('Goxua');
const mar = sampleSponsor('Mar');

const empty = (): Project => createProject({ name: 'Final' });

describe('patrocinadores del proyecto', () => {
  it('añade uno una sola vez', () => {
    const once = addProjectSponsor(empty(), goxua);
    expect(once.sponsors).toEqual([goxua]);
    expect(addProjectSponsor(once, goxua)).toBe(once);
  });

  it('los mueve sin salir de la lista', () => {
    const project = addProjectSponsor(addProjectSponsor(empty(), goxua), mar);
    expect(moveProjectSponsor(project, mar.id, -1).sponsors?.map(({ id }) => id)).toEqual([mar.id, goxua.id]);
    expect(moveProjectSponsor(project, goxua.id, -1)).toBe(project);
    expect(moveProjectSponsor(project, mar.id, 1)).toBe(project);
  });

  it('al quitarlo también sale de las piezas, que se conservan', () => {
    let project = addProjectSponsor(addProjectSponsor(empty(), goxua), mar);
    project = addSponsorPiece(project, 'fixed', 'fijo').project;
    const removed = removeProjectSponsor(project, goxua.id);
    expect(removed.sponsors?.map(({ id }) => id)).toEqual([mar.id]);
    expect(removed.sponsorPieces?.[0]?.sponsorIds).toEqual([mar.id]);
    expect(sponsorPiecesProblem(removed.sponsorPieces!, removed.sponsors!)).toBeNull();
  });
});

describe('piezas', () => {
  const withSponsors = () => addProjectSponsor(addProjectSponsor(empty(), goxua), mar);

  it('la nueva lleva a todos los patrocinadores del proyecto', () => {
    const { project, id } = addSponsorPiece(withSponsors(), 'carousel', 'c1');
    expect(id).toBe('c1');
    expect(project.sponsorPieces?.[0]).toMatchObject({ kind: 'carousel', sponsorIds: [goxua.id, mar.id] });
  });

  it('no pasa de 8 ni repite la pantalla final', () => {
    let project = withSponsors();
    for (let count = 0; count < MAX_SPONSOR_PIECES; count++) project = addSponsorPiece(project, 'fixed').project;
    expect(addPieceProblem(project, 'fixed')).toMatch(/8 piezas/);
    expect(addSponsorPiece(project, 'fixed').project).toBe(project);

    const closing = addSponsorPiece(withSponsors(), 'closing').project;
    expect(addPieceProblem(closing, 'closing')).toMatch(/Pantalla final/);
    expect(addPieceProblem(closing, 'fixed')).toBeNull();
  });

  it('cambia una pieza sin tocar su tipo ni su identificador', () => {
    const { project } = addSponsorPiece(withSponsors(), 'fixed', 'f');
    const changed = changeSponsorPiece(project, 'f', { opacity: 0.5, id: 'otro', kind: 'closing' } as never);
    expect(changed.sponsorPieces?.[0]).toMatchObject({ id: 'f', kind: 'fixed', opacity: 0.5 });
  });

  it('al quitar la última, el proyecto vuelve a no tener piezas', () => {
    const { project } = addSponsorPiece(withSponsors(), 'fixed', 'f');
    expect(removeSponsorPiece(project, 'f')).not.toHaveProperty('sponsorPieces');
    expect(removeSponsorPiece(project, 'f').sponsors).toEqual([goxua, mar]);
  });

  it('pone y quita un patrocinador de una pieza', () => {
    const { project } = addSponsorPiece(withSponsors(), 'fixed', 'f');
    const off = togglePieceSponsor(project, 'f', goxua.id, false);
    expect(off.sponsorPieces?.[0]?.sponsorIds).toEqual([mar.id]);
    expect(togglePieceSponsor(off, 'f', goxua.id, true).sponsorPieces?.[0]?.sponsorIds).toEqual([mar.id, goxua.id]);
  });
});

describe('patrocinador en la portada', () => {
  it('añade su logo como imagen y lo suma a los del proyecto', () => {
    const { project, id } = addSponsorToCover(empty(), goxua);
    const design = coverDesignOf(project);
    const added = design.elements.find((item) => item.id === id);
    expect(added).toMatchObject({ kind: 'image', visible: true });
    expect(design.images[added!.image!]).toEqual(goxua.logo);
    expect(project.sponsors).toEqual([goxua]);
  });

  it('si ya era del proyecto, no se repite', () => {
    const first = addSponsorToCover(empty(), goxua).project;
    const second = addSponsorToCover(first, goxua).project;
    expect(second.sponsors).toEqual([goxua]);
    expect(coverDesignOf(second).elements.filter(({ kind }) => kind === 'image')).toHaveLength(2);
  });
});
