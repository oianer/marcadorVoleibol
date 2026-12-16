// Preguntas sobre la biblioteca de patrocinadores: la pantalla de la biblioteca y al importar un proyecto.
import { missingFromLibrary, type Sponsor } from '../domain/sponsor';
import type { Project } from '../domain/project';
import type { RepeatedChoice, SponsorStore } from '../services/sponsor-store';
import { choiceDialog } from './choice-dialog';

/** El nombre de uno importado ya está en la biblioteca. */
export function askRepeatedSponsor(existing: Sponsor, signal: AbortSignal): Promise<RepeatedChoice> {
  return choiceDialog(
    `Ya tienes «${existing.name}» en la biblioteca. ¿Qué quieres hacer con el del archivo?`,
    [
      { value: 'replace', label: 'Sustituir', className: 'button--destructive' },
      { value: 'both', label: 'Conservar los dos', className: 'button--filled' },
    ],
    { signal },
  );
}

/**
 * Ofrece añadir a la biblioteca los patrocinadores de un proyecto importado que no están en ella. El
 * proyecto los conserva igual: si algo falla, no impide abrirlo.
 */
export async function offerSponsors(
  project: Project,
  store: SponsorStore,
  signal: AbortSignal,
): Promise<void> {
  if (!project.sponsors?.length) return;
  try {
    const missing = missingFromLibrary(project, await store.list());
    if (missing.length === 0 || signal.aborted) return;
    const names = missing.map(({ name }) => `«${name}»`).join(', ');
    const choice = await choiceDialog(
      missing.length === 1
        ? `El patrocinador ${names} del proyecto no está en tu biblioteca.`
        : `Estos patrocinadores del proyecto no están en tu biblioteca: ${names}.`,
      [{ value: 'add', label: 'Añadir a la biblioteca', className: 'button--filled' }],
      { cancelLabel: 'Ahora no', signal },
    );
    if (choice !== 'add') return;
    await store.importSponsors(missing, (existing) => askRepeatedSponsor(existing, signal));
  } catch (error) {
    console.error('No se han podido añadir los patrocinadores a la biblioteca', error);
  }
}
