// Diseños guardados de un proyecto. El activo es el que se edita, se previsualiza y se exporta.
import { createDesign } from './create-project';
import type { Project, ScoreboardDesign } from './project';

type Designs = Pick<Project, 'designs' | 'activeDesignId'>;

export function activeDesign({ designs, activeDesignId }: Designs): ScoreboardDesign {
  return designs.find((design) => design.id === activeDesignId) ?? designs[0]!;
}

export function selectDesign(project: Project, id: string): Project {
  if (id === project.activeDesignId || !project.designs.some((design) => design.id === id)) {
    return project;
  }
  return { ...project, activeDesignId: id };
}

export function updateActiveDesign(
  project: Project,
  change: (design: ScoreboardDesign) => Partial<Omit<ScoreboardDesign, 'id'>>,
): Project {
  const active = activeDesign(project);
  const changed = { ...active, ...change(active) };
  return {
    ...project,
    designs: project.designs.map((design) => (design.id === active.id ? changed : design)),
  };
}

/** Añade un diseño con los valores por defecto y lo activa. */
export function addDesign(project: Project): Project {
  return append(project, createDesign(freeName(project, 'Marcador')));
}

/** Copia el diseño activo y activa la copia. */
export function duplicateActiveDesign(project: Project): Project {
  const active = activeDesign(project);
  const name = freeName(project, `${active.name} (copia)`);
  return append(project, { ...active, id: crypto.randomUUID(), name });
}

/** Si era el activo, pasa a serlo el siguiente o, si no hay, el anterior. El último no se elimina. */
export function removeDesign(project: Project, id: string): Project {
  const index = project.designs.findIndex((design) => design.id === id);
  if (index < 0 || project.designs.length === 1) return project;
  const designs = project.designs.filter((design) => design.id !== id);
  const activeDesignId =
    id === project.activeDesignId
      ? designs[Math.min(index, designs.length - 1)]!.id
      : project.activeDesignId;
  return { ...project, designs, activeDesignId };
}

function append(project: Project, design: ScoreboardDesign): Project {
  return { ...project, designs: [...project.designs, design], activeDesignId: design.id };
}

/** `Marcador`, `Marcador 2`, `Marcador 3`… */
function freeName({ designs }: Designs, base: string): string {
  const taken = new Set(designs.map((design) => design.name));
  let name = base;
  for (let number = 2; taken.has(name); number++) name = `${base} ${number}`;
  return name;
}
