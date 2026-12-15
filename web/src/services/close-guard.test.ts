import { expect, it, vi } from 'vitest';
import { createCloseGuard } from './close-guard';

function setup(unsaved: boolean, savedByFlush: boolean, answer = false, videos = 0) {
  const store = {
    state: { project: null, unsaved, saveFailed: false },
    flush: vi.fn(async () => {
      if (savedByFlush) store.state.unsaved = false;
    }),
  };
  const confirm = vi.fn(async () => answer);
  const pendingVideos = vi.fn(async () => videos);
  const confirmCancel = vi.fn(async () => answer);
  const close = vi.fn(async () => {});
  const guard = createCloseGuard(store, confirm, pendingVideos, confirmCancel, close);
  return { store, confirm, pendingVideos, confirmCancel, close, guard };
}

it('sin cambios pendientes, cierra', async () => {
  const { guard, confirm, close } = setup(false, false);
  await guard();
  expect(close).toHaveBeenCalledOnce();
  expect(confirm).not.toHaveBeenCalled();
});

it('guarda lo pendiente antes de cerrar', async () => {
  const { guard, store, confirm, close } = setup(true, true);
  await guard();
  expect(store.flush).toHaveBeenCalledOnce();
  expect(close).toHaveBeenCalledOnce();
  expect(confirm).not.toHaveBeenCalled();
});

it.each([true, false])('si no se puede guardar, pregunta (%s)', async (answer) => {
  const { guard, confirm, close } = setup(true, false, answer);
  await guard();
  expect(confirm).toHaveBeenCalledOnce();
  expect(close).toHaveBeenCalledTimes(answer ? 1 : 0);
});

it('no pregunta dos veces a la vez, pero sí otra vez más tarde', async () => {
  const { guard, confirm } = setup(true, false);
  await Promise.all([guard(), guard()]);
  expect(confirm).toHaveBeenCalledOnce();
  await guard();
  expect(confirm).toHaveBeenCalledTimes(2);
});

it('si guardar no termina, pregunta', async () => {
  vi.useFakeTimers();
  const { guard, store, confirm } = setup(true, false);
  store.flush.mockImplementation(() => new Promise(() => {}));
  const closing = guard();
  await vi.advanceTimersByTimeAsync(5000);
  await closing;
  expect(confirm).toHaveBeenCalledOnce();
  vi.useRealTimers();
});

it.each([true, false])('si se está generando el vídeo, pregunta (%s)', async (answer) => {
  const { guard, confirmCancel, close } = setup(false, false, answer, 3);
  await guard();
  expect(confirmCancel).toHaveBeenCalledWith(3);
  expect(close).toHaveBeenCalledTimes(answer ? 1 : 0);
});

it('si no se sabe si se está generando, cierra', async () => {
  const { guard, pendingVideos, close } = setup(false, false);
  pendingVideos.mockRejectedValue(new Error());
  await guard();
  expect(close).toHaveBeenCalledOnce();
});
