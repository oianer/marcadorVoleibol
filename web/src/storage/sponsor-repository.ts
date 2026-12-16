import type { Sponsor } from '../domain/sponsor';

export interface SponsorRepository {
  list(): Promise<Sponsor[]>;
  /** Todos o ninguno. */
  save(sponsors: readonly Sponsor[]): Promise<void>;
  delete(id: string): Promise<void>;
}

const SPONSORS = 'sponsors';

/**
 * Base de datos propia, aparte de la de los proyectos (S1): su versión no depende de la del esquema
 * del paquete y borrar un proyecto nunca toca la biblioteca.
 */
export class IndexedDbSponsorRepository implements SponsorRepository {
  readonly #databaseName: string;
  #database: Promise<IDBDatabase> | null = null;

  constructor(databaseName = 'volleyscore-sponsors') {
    this.#databaseName = databaseName;
  }

  list(): Promise<Sponsor[]> {
    return this.#run('readonly', (store) => [store.getAll()]).then(([sponsors]) => sponsors as Sponsor[]);
  }

  async save(sponsors: readonly Sponsor[]): Promise<void> {
    if (sponsors.length === 0) return;
    await this.#run('readwrite', (store) => sponsors.map((sponsor) => store.put(sponsor)));
  }

  async delete(id: string): Promise<void> {
    await this.#run('readwrite', (store) => [store.delete(id)]);
  }

  async #run(
    mode: IDBTransactionMode,
    operations: (store: IDBObjectStore) => IDBRequest[],
  ): Promise<unknown[]> {
    const database = await this.#open();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(SPONSORS, mode);
      const requests = operations(transaction.objectStore(SPONSORS));
      // Se espera a la transacción, no a las peticiones: la falta de espacio aparece al confirmarla.
      transaction.oncomplete = () => resolve(requests.map((request) => request.result));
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
      const request = indexedDB.open(this.#databaseName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(SPONSORS, { keyPath: 'id' });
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
