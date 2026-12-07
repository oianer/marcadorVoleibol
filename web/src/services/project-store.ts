import type { Project } from '../domain/project';
import type { ProjectRepository } from '../storage/project-repository';

export interface ProjectStoreState {
  /** Proyecto abierto. */
  readonly project: Project | null;
  /** Hay cambios que aún no están guardados. */
  readonly unsaved: boolean;
  /** El último guardado falló; sigue así hasta que se consigue guardar todo. */
  readonly saveFailed: boolean;
}

type Listener = (state: ProjectStoreState) => void;

/** Almacén observable del proyecto abierto. Guarda cada cambio automáticamente. */
export class ProjectStore {
  readonly #repository: ProjectRepository;
  readonly #listeners = new Set<Listener>();
  /** Última versión sin guardar de cada proyecto; si el guardado falla, no se pierde al abrir otro. */
  readonly #pending = new Map<string, Project>();
  #saving: Promise<void> | null = null;
  #opening = 0;
  #state: ProjectStoreState = { project: null, unsaved: false, saveFailed: false };

  constructor(repository: ProjectRepository) {
    this.#repository = repository;
  }

  get state(): ProjectStoreState {
    return this.#state;
  }

  /** Devuelve la función que cancela la suscripción. */
  subscribe(listener: Listener): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /** Incluye los proyectos que no se han podido guardar. */
  async list(): Promise<Project[]> {
    const projects = new Map((await this.#repository.list()).map((p) => [p.id, p]));
    for (const project of this.#pending.values()) projects.set(project.id, project);
    return [...projects.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  /** Devuelve `false` si no existe. */
  async open(id: string): Promise<boolean> {
    const opening = ++this.#opening;
    if (this.#state.project?.id === id) return true;
    const project = this.#pending.get(id) ?? (await this.#repository.get(id));
    if (!project) return false;
    // Mientras se leía se ha podido abrir o cerrar otro.
    if (opening === this.#opening) this.#setState({ project });
    return true;
  }

  close(): void {
    this.#opening++;
    this.#setState({ project: null });
  }

  /** Guarda un proyecto nuevo y lo abre. */
  add(project: Project): Promise<void> {
    this.#opening++;
    return this.#change(project);
  }

  /** Modifica el proyecto abierto. `change` no debe alterar el que recibe. */
  update(change: (project: Project) => Project): void {
    const current = this.#state.project;
    if (!current) throw new Error('No hay ningún proyecto abierto.');
    const changed = change(current);
    if (changed === current) return;
    void this.#change({ ...changed, id: current.id, updatedAt: new Date().toISOString() });
  }

  /** Si falla, el proyecto se conserva, pero queda cerrado. */
  async delete(id: string): Promise<void> {
    if (this.#state.project?.id === id) this.close();
    const unsaved = this.#pending.get(id);
    this.#pending.delete(id);
    // Un guardado en curso que terminase después lo haría reaparecer.
    await this.#saving;
    try {
      await this.#repository.delete(id);
    } catch (error) {
      if (unsaved && !this.#pending.has(id)) this.#pending.set(id, unsaved);
      throw error;
    } finally {
      this.#updateSaveState(this.#state.saveFailed);
    }
  }

  /** Guarda lo pendiente; sirve también para reintentar. No falla: el resultado está en `state`. */
  flush(): Promise<void> {
    if (this.#pending.size === 0) return this.#saving ?? Promise.resolve();
    return (this.#saving ??= this.#savePending());
  }

  #change(project: Project): Promise<void> {
    this.#pending.set(project.id, project);
    this.#setState({ project, unsaved: true });
    return this.flush();
  }

  /** De uno en uno y siempre la última versión, para que una antigua no pise a otra más nueva. */
  async #savePending(): Promise<void> {
    const attempted = new Set<Project>();
    let failed = false;
    for (;;) {
      const project = [...this.#pending.values()].find((p) => !attempted.has(p));
      if (!project) break;
      attempted.add(project);
      try {
        await this.#repository.save(project);
        if (this.#pending.get(project.id) === project) this.#pending.delete(project.id);
      } catch (error) {
        console.error('No se ha podido guardar el proyecto', error);
        failed = true;
      }
    }
    // Sin `await` desde la última comprobación: ningún cambio puede quedarse sin guardar.
    this.#saving = null;
    this.#updateSaveState(failed);
  }

  #updateSaveState(failed: boolean): void {
    const unsaved = this.#pending.size > 0;
    this.#setState({ unsaved, saveFailed: unsaved && failed });
  }

  #setState(change: Partial<ProjectStoreState>): void {
    this.#state = { ...this.#state, ...change };
    for (const listener of [...this.#listeners]) listener(this.#state);
  }
}
