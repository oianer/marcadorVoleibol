import type { Project } from './project';

/** Copia independiente, con otro identificador. Compartir el resto es seguro porque es inmutable. */
export function duplicateProject(project: Project, now = new Date()): Project {
  const timestamp = now.toISOString();
  return {
    ...project,
    id: crypto.randomUUID(),
    createdAt: timestamp,
    updatedAt: timestamp,
    match: { ...project.match, name: `${project.match.name} (copia)` },
  };
}
