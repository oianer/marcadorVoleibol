import { isCloudId } from '../domain/live-cloud';

const KEY = 'volleyscore-device-id';

/**
 * Id de este dispositivo para la nube (L4): con él se sabe quién tiene el control de un partido.
 * Se crea la primera vez y se conserva entre visitas.
 */
export function deviceId(storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): string {
  const saved = storage.getItem(KEY);
  if (isCloudId(saved)) return saved;
  const id = crypto.randomUUID();
  storage.setItem(KEY, id);
  return id;
}
