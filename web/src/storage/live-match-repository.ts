import { defaultLiveRules, newCloudLink, type LiveMatch } from '../domain/live-match';

/** Partidos en directo guardados en el móvil (L2), aparte de los proyectos. */
export interface LiveMatchRepository {
  /** Del modificado más recientemente al más antiguo. */
  list(): Promise<LiveMatch[]>;
  get(id: string): Promise<LiveMatch | undefined>;
  save(match: LiveMatch): Promise<void>;
  delete(id: string): Promise<void>;
}

const DATABASE_VERSION = 1;

/**
 * Los partidos guardados antes del envío a la nube no tienen credenciales, y los anteriores a los
 * ajustes del partido no tienen reglas, ni lo que se puede rehacer, ni el intercambio.
 */
type StoredMatch = Omit<LiveMatch, 'cloud' | 'rules' | 'redo' | 'swapped'> &
  Partial<Pick<LiveMatch, 'cloud' | 'rules' | 'redo' | 'swapped'>>;

export function upgradeStoredMatch({ cloud, rules, redo, swapped, ...match }: StoredMatch): LiveMatch {
  return {
    ...match,
    cloud: cloud ?? newCloudLink(),
    rules: rules ?? defaultLiveRules(match.bestOf),
    redo: redo ?? [],
    swapped: swapped ?? false,
  };
}
const MATCHES = 'matches';

/** Su propia base de datos: su versión no depende del esquema de los proyectos. */
export class IndexedDbLiveMatchRepository implements LiveMatchRepository {
  readonly #databaseName: string;
  #database: Promise<IDBDatabase> | null = null;

  constructor(databaseName = 'volleyscore-live') {
    this.#databaseName = databaseName;
  }

  async list(): Promise<LiveMatch[]> {
    const matches = await this.#run<StoredMatch[]>('readonly', (store) => store.getAll());
    return matches.map(upgradeStoredMatch).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async get(id: string): Promise<LiveMatch | undefined> {
    const match = await this.#run<StoredMatch | undefined>('readonly', (store) => store.get(id));
    return match && upgradeStoredMatch(match);
  }

  async save(match: LiveMatch): Promise<void> {
    await this.#run<IDBValidKey>('readwrite', (store) => store.put(match));
  }

  async delete(id: string): Promise<void> {
    await this.#run<undefined>('readwrite', (store) => store.delete(id));
  }

  async #run<T>(
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    const database = await this.#open();
    return new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(MATCHES, mode);
      const request = operation(transaction.objectStore(MATCHES));
      // Se espera a la transacción: así el evento ya está en disco cuando se da por guardado.
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () =>
        reject(transaction.error ?? new Error('El navegador ha cancelado la operación.'));
    });
  }

  #open(): Promise<IDBDatabase> {
    if (this.#database) return this.#database;
    const forget = () => {
      this.#database = null;
    };
    const opening = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(this.#databaseName, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(MATCHES, { keyPath: 'id' });
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        database.onclose = forget;
        database.onversionchange = () => {
          database.close();
          forget();
        };
        resolve(database);
      };
    });
    this.#database = opening;
    opening.catch(forget);
    return opening;
  }
}
