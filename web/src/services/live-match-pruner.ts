import type { LiveMatch } from '../domain/live-match';
import type { LiveMatchRepository } from '../storage/live-match-repository';
import type { LiveCloudClient } from './live-cloud-client';

/**
 * Los partidos guardados en el dispositivo que siguen existiendo en la nube. Los que la nube ya no
 * tiene (caducados o borrados) no se pueden seguir ni anotar: se eliminan del dispositivo para que
 * no aparezcan en la lista. Sin conexión, o si la nube no responde, se dan todos; los que aún no
 * tienen código se crean al abrirlos y también se dan.
 */
export async function availableMatches(
  live: LiveMatchRepository,
  cloud: Pick<LiveCloudClient, 'readSummary'>,
): Promise<LiveMatch[]> {
  const matches = await live.list();
  const gone = await Promise.all(
    matches.map(async ({ id, cloud: { code } }) => {
      if (code === null || (await cloud.readSummary(code)).kind !== 'missing') return false;
      try {
        await live.delete(id);
      } catch (error) {
        console.error('No se ha podido eliminar un partido que ya no está en la nube', error);
      }
      return true;
    }),
  );
  return matches.filter((_, index) => !gone[index]);
}
