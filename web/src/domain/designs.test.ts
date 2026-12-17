import { describe, expect, it } from 'vitest';
import { createProject } from './create-project';
import {
  activeDesign,
  addDesign,
  duplicateActiveDesign,
  removeDesign,
  selectDesign,
  updateActiveDesign,
} from './designs';

const project = createProject({ name: 'Final' });
const first = project.designs[0]!;

describe('diseños guardados', () => {
  it('cambiar el activo no altera los demás', () => {
    const two = duplicateActiveDesign(project);
    const changed = updateActiveDesign(two, () => ({ layout: 'compact' }));

    expect(activeDesign(changed).layout).toBe('compact');
    expect(changed.designs[0]).toBe(first);
  });

  it('al elegir otro se conserva el anterior', () => {
    const two = addDesign(project);
    const back = selectDesign(two, first.id);

    expect(activeDesign(back)).toBe(first);
    expect(back.designs).toBe(two.designs);
  });

  it('un proyecto nuevo y «Nuevo» muestran la abreviatura', () => {
    expect(first.nameStyle).toBe('abbreviation');
    expect(activeDesign(addDesign(project)).nameStyle).toBe('abbreviation');
  });

  it('«Duplicar» y los diseños con nombre corto conservan el suyo', () => {
    const short = updateActiveDesign(project, () => ({ nameStyle: 'short' }));
    expect(activeDesign(duplicateActiveDesign(short)).nameStyle).toBe('short');
    expect(activeDesign(selectDesign(addDesign(short), first.id)).nameStyle).toBe('short');
  });

  it('elegir uno que no existe no cambia nada', () => {
    expect(selectDesign(project, 'otro')).toBe(project);
  });

  it('da nombres distintos a los nuevos y a las copias', () => {
    const names = duplicateActiveDesign(
      selectDesign(duplicateActiveDesign(addDesign(project)), first.id),
    ).designs.map((design) => design.name);

    expect(names).toEqual(['Marcador', 'Marcador 2', 'Marcador 2 (copia)', 'Marcador (copia)']);
  });

  it('la copia es igual salvo el identificador y el nombre, y queda activa', () => {
    const copy = activeDesign(duplicateActiveDesign(project));

    expect(copy.id).not.toBe(first.id);
    expect({ ...copy, id: first.id, name: first.name }).toEqual(first);
  });

  it('no se puede eliminar el último', () => {
    expect(removeDesign(project, first.id)).toBe(project);
  });

  it('al eliminar el activo pasa a serlo un vecino', () => {
    const three = addDesign(addDesign(project));
    const [, second, third] = three.designs;

    expect(removeDesign(three, third!.id).activeDesignId).toBe(second!.id);
    expect(removeDesign(selectDesign(three, first.id), first.id).activeDesignId).toBe(second!.id);
  });

  it('al eliminar otro el activo no cambia', () => {
    const two = addDesign(project);

    expect(removeDesign(two, first.id).activeDesignId).toBe(two.activeDesignId);
  });
});
