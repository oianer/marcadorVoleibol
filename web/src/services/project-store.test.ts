import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createProject } from '../domain/create-project';
import type { Project } from '../domain/project';
import { IndexedDbProjectRepository } from '../storage/project-repository';
import { ProjectStore } from './project-store';

let repository: IndexedDbProjectRepository;
let store: ProjectStore;

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.spyOn(console, 'error').mockImplementation(() => {});
  repository = new IndexedDbProjectRepository();
  store = new ProjectStore(repository);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const rename =
  (name: string) =>
  (project: Project): Project => ({ ...project, match: { ...project.match, name } });

const quotaError = () => new DOMException('Sin espacio', 'QuotaExceededError');

async function storedName(id: string): Promise<string | undefined> {
  return (await new IndexedDbProjectRepository().get(id))?.match.name;
}

async function addProject(name = 'Inicial'): Promise<Project> {
  const project = createProject({ name }, new Date('2026-01-01'));
  await store.add(project);
  return project;
}

describe('guardado automático', () => {
  it('guarda cada cambio sin pedirlo', async () => {
    const { id, updatedAt } = await addProject();
    store.update(rename('Nuevo'));
    expect(store.state).toMatchObject({ unsaved: true, saveFailed: false });
    await vi.waitFor(() => expect(store.state.unsaved).toBe(false));

    const reopened = new ProjectStore(new IndexedDbProjectRepository());
    expect(await reopened.open(id)).toBe(true);
    expect(reopened.state.project).toEqual(store.state.project);
    expect(reopened.state.project?.match.name).toBe('Nuevo');
    expect(reopened.state.project!.updatedAt > updatedAt).toBe(true);
  });

  it('con cambios seguidos, guarda el último y nunca dos a la vez', async () => {
    const { id } = await addProject();
    let active = 0;
    let maxActive = 0;
    const save = repository.save.bind(repository);
    const spy = vi.spyOn(repository, 'save').mockImplementation(async (project) => {
      maxActive = Math.max(maxActive, ++active);
      await save(project);
      active--;
    });
    for (let i = 1; i <= 50; i++) store.update(rename(`Cambio ${i}`));
    await store.flush();
    expect(await storedName(id)).toBe('Cambio 50');
    expect(maxActive).toBe(1);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('guarda un cambio hecho justo al terminar otro guardado', async () => {
    const { id } = await addProject();
    const unsubscribe = store.subscribe((state) => {
      if (state.unsaved) return;
      unsubscribe();
      store.update(rename('Segundo'));
    });
    store.update(rename('Primero'));
    await vi.waitFor(async () => expect(await storedName(id)).toBe('Segundo'));
    await vi.waitFor(() => expect(store.state.unsaved).toBe(false));
  });

  it('no guarda si nada cambia', async () => {
    await addProject();
    const spy = vi.spyOn(repository, 'save');
    store.update((project) => project);
    expect(spy).not.toHaveBeenCalled();
  });

  it('avisa a los suscritos hasta que cancelan', async () => {
    await addProject();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.update(rename('Nuevo'));
    expect(listener.mock.lastCall?.[0].project.match.name).toBe('Nuevo');
    await store.flush();
    unsubscribe();
    listener.mockClear();
    store.update(rename('Otro'));
    await store.flush();
    expect(listener).not.toHaveBeenCalled();
  });

  it('exige un proyecto abierto', () => {
    expect(() => store.update(rename('X'))).toThrow('No hay ningún proyecto abierto');
  });
});

describe('fallo de guardado', () => {
  it('lo señala, conserva el cambio y se recupera al reintentar', async () => {
    const { id } = await addProject();
    vi.spyOn(repository, 'save').mockRejectedValueOnce(quotaError());
    store.update(rename('Nuevo'));
    await store.flush();
    expect(store.state).toMatchObject({ unsaved: true, saveFailed: true });
    expect(store.state.project?.match.name).toBe('Nuevo');
    expect(await storedName(id)).toBe('Inicial');

    await store.flush();
    expect(store.state).toMatchObject({ unsaved: false, saveFailed: false });
    expect(await storedName(id)).toBe('Nuevo');
  });

  it('el aviso sigue mientras los siguientes cambios también fallen', async () => {
    await addProject();
    vi.spyOn(repository, 'save').mockRejectedValue(quotaError());
    store.update(rename('Uno'));
    await store.flush();
    const seen: boolean[] = [];
    store.subscribe((state) => seen.push(state.saveFailed));
    store.update(rename('Dos'));
    await store.flush();
    expect(new Set(seen)).toEqual(new Set([true]));
  });

  it('no pierde lo que no se guardó al abrir otro proyecto', async () => {
    const first = await addProject('Primero');
    const second = await addProject('Segundo');
    await store.open(first.id);
    const save = vi.spyOn(repository, 'save').mockRejectedValue(quotaError());
    store.update(rename('Sin guardar'));
    await store.flush();
    await store.open(second.id);
    expect((await store.list()).map((p) => p.match.name)).toEqual(['Sin guardar', 'Segundo']);
    await store.open(first.id);
    expect(store.state.project?.match.name).toBe('Sin guardar');

    save.mockRestore();
    await store.flush();
    expect(await storedName(first.id)).toBe('Sin guardar');
  });
});

describe('abrir y eliminar', () => {
  it('indica si el proyecto no existe', async () => {
    expect(await store.open('no')).toBe(false);
    expect(store.state.project).toBeNull();
  });

  it('si se abren dos seguidos, queda el último', async () => {
    const first = await addProject('Primero');
    const second = await addProject('Segundo');
    store.close();
    await Promise.all([store.open(first.id), store.open(second.id)]);
    expect(store.state.project?.id).toBe(second.id);
  });

  it('un proyecto eliminado no reaparece por un guardado en curso', async () => {
    const { id } = await addProject();
    store.update(rename('Uno'));
    store.update(rename('Dos'));
    await store.delete(id);
    expect(store.state).toEqual({ project: null, unsaved: false, saveFailed: false });
    expect(await store.list()).toEqual([]);
  });

  it('si no se puede eliminar, se conserva lo que faltaba por guardar', async () => {
    const { id } = await addProject();
    vi.spyOn(repository, 'save').mockRejectedValueOnce(quotaError());
    store.update(rename('Sin guardar'));
    await store.flush();
    vi.spyOn(repository, 'delete').mockRejectedValueOnce(quotaError());
    await expect(store.delete(id)).rejects.toThrow();
    expect(store.state).toMatchObject({ unsaved: true, saveFailed: true });
    await store.open(id);
    expect(store.state.project?.match.name).toBe('Sin guardar');
  });
});
