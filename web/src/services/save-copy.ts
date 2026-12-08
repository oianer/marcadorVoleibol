import { element } from '../components/element';
import type { Project } from '../domain/project';
import { exportFileName, exportProject } from '../export/export-project';
import type { Desktop } from './desktop';
import { loadTextMeasurer } from './text-measurer';

/** El proyecto completo, en ZIP. */
export async function createPackage(project: Project): Promise<Blob> {
  return exportProject(project, { measure: await loadTextMeasurer() });
}

/** Guarda la copia donde se elija o, en un navegador, la descarga. `null` si se cancela. */
export async function saveCopy(project: Project, desktop: Desktop | null): Promise<string | null> {
  const zip = await createPackage(project);
  const name = exportFileName(project);
  if (desktop) return desktop.saveZip(name, zip);
  const url = URL.createObjectURL(zip);
  element('a', { href: url, download: name }).click();
  // No de inmediato: algunos navegadores aún no han empezado a leerlo.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return name;
}
