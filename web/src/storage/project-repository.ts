import type { Project } from '../domain/project';

export interface ProjectRepository {
  /** Del modificado más recientemente al más antiguo. */
  list(): Promise<Project[]>;
  get(id: string): Promise<Project | undefined>;
  save(project: Project): Promise<void>;
  delete(id: string): Promise<void>;
}

const DATABASE_VERSION = 1;
const PROJECTS = 'projects';

export class IndexedDbProjectRepository implements ProjectRepository {
  readonly #databaseName: string;
  #database: Promise<IDBDatabase> | null = null;

  constructor(databaseName = 'volleyscore') {
    this.#databaseName = databaseName;
  }

  async list(): Promise<Project[]> {
    const projects = await this.#run<Project[]>('readonly', (store) => store.getAll());
    return projects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  get(id: string): Promise<Project | undefined> {
    return this.#run<Project | undefined>('readonly', (store) => store.get(id));
  }

  async save(project: Project): Promise<void> {
    await this.#run<IDBValidKey>('readwrite', (store) => store.put(project));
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
      const transaction = database.transaction(PROJECTS, mode);
      const request = operation(transaction.objectStore(PROJECTS));
      // Se espera a la transacción, no a la petición: la falta de espacio puede aparecer al confirmarla.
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
        request.result.createObjectStore(PROJECTS, { keyPath: 'id' });
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        database.onclose = forget;
        // Otra pestaña necesita actualizar o borrar la base de datos.
        database.onversionchange = () => {
          database.close();
          forget();
        };
        resolve(database);
      };
    });
    this.#database = opening;
    // Si no se puede abrir, se vuelve a intentar en la siguiente operación.
    opening.catch(forget);
    return opening;
  }
}
