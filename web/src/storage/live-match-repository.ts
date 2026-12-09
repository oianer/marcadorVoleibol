import type { LiveMatch } from '../domain/live-match';

/** Partidos en directo guardados en el móvil (L2), aparte de los proyectos. */
export interface LiveMatchRepository {
  /** Del modificado más recientemente al más antiguo. */
  list(): Promise<LiveMatch[]>;
  get(id: string): Promise<LiveMatch | undefined>;
  save(match: LiveMatch): Promise<void>;
  delete(id: string): Promise<void>;
}

const DATABASE_VERSION = 1;
const MATCHES = 'matches';

/** Su propia base de datos: su versión no depende del esquema de los proyectos. */
export class IndexedDbLiveMatchRepository implements LiveMatchRepository {
  readonly #databaseName: string;
  #database: Promise<IDBDatabase> | null = null;

  constructor(databaseName = 'volleyscore-live') {
    this.#databaseName = databaseName;
  }

  async list(): Promise<LiveMatch[]> {
    const matches = await this.#run<LiveMatch[]>('readonly', (store) => store.getAll());
    return matches.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  get(id: string): Promise<LiveMatch | undefined> {
    return this.#run<LiveMatch | undefined>('readonly', (store) => store.get(id));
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
