import { describe, expect, it } from 'vitest';
import {
  addTimeout,
  closeSet,
  correctServe,
  createLiveMatch,
  formatCountdown,
  fromCloudRecord,
  hasUnsentChanges,
  loseControl,
  markSent,
  scorePoint,
  setBreakCountdown,
  startNextSet,
  timeoutCountdown,
  timeoutNeedsConfirmation,
  undoLast,
  unsentChanges,
  validateNewLiveMatch,
  viewLiveMatch,
  withReadCode,
  type LiveMatch,
  type NewLiveMatch,
} from './live-match';
import { isEditKey, toCloudMatch } from './live-cloud';
import type { TeamId } from './project';

const input = (over: Partial<NewLiveMatch> = {}): NewLiveMatch => ({
  teams: { A: { name: 'Peñón', color: '#1d4ed8' }, B: { name: 'Ugao', color: '#b91c1c' } },
  bestOf: 5,
  firstServe: 'A',
  ...over,
});

const at = (time: string) => new Date(`2026-12-09T${time}Z`);
const start = (over: Partial<NewLiveMatch> = {}) => createLiveMatch(input(over), at('18:00:00.000'));

/** Un punto por letra. */
const play = (match: LiveMatch, teams: string) =>
  [...teams].reduce((current, team) => scorePoint(current, team as TeamId), match);
/** Lleva el set al marcador indicado, alternando y terminando con el ganador. */
const winSet = (match: LiveMatch, team: TeamId, points = 25) => {
  const other: TeamId = team === 'A' ? 'B' : 'A';
  return play(match, team.repeat(points - 1) + other.repeat(points - 2) + team);
};

const view = viewLiveMatch;
const score = (match: LiveMatch) => view(match).state.set!.score;
const serving = (match: LiveMatch) => view(match).state.set!.serving;

describe('crear', () => {
  it('con lo mínimo empieza el set 1 con 0-0, a 25 y el quinto a 15', () => {
    const match = start();
    expect(match.events).toHaveLength(1);
    expect(match.events[0]).toMatchObject({
      type: 'set_start',
      videoTimeMs: null,
      recordedAt: '2026-12-09T18:00:00.000Z',
      payload: { setNumber: 1, score: { A: 0, B: 0 }, serving: 'A', targetPoints: 25, minLead: 2 },
    });
    expect(view(match).phase).toBe('playing');
    expect(match.revision).toBe(1);
    expect(match.sent).toBeNull();
  });

  it('rechaza un nombre vacío e indica cuál falta', () => {
    const teams = { A: { name: '  ', color: '#000000' }, B: { name: 'Ugao', color: '#ffffff' } };
    expect(validateNewLiveMatch(input({ teams }))).toEqual(['Falta el nombre del equipo local.']);
    expect(() => createLiveMatch(input({ teams }))).toThrow('local');
  });

  it('quita los espacios de los nombres', () => {
    const teams = { A: { name: ' Peñón ', color: '#000000' }, B: { name: 'Ugao', color: '#ffffff' } };
    expect(createLiveMatch(input({ teams })).teams.A.name).toBe('Peñón');
  });
});

describe('puntos y saque', () => {
  it('registra la hora real del toque', () => {
    const match = scorePoint(start(), 'B', at('18:32:05.120'));
    expect(match.events.at(-1)).toMatchObject({
      type: 'point',
      team: 'B',
      videoTimeMs: null,
      recordedAt: '2026-12-09T18:32:05.120Z',
    });
    expect(match.updatedAt).toBe('2026-12-09T18:32:05.120Z');
  });

  it('deduce el saque: si gana quien recibe, pasa a sacar', () => {
    const match = start();
    expect(serving(match)).toBe('A');
    expect(serving(scorePoint(match, 'A'))).toBe('A');
    expect(serving(scorePoint(match, 'B'))).toBe('B');
  });

  it('corrige el saque y los puntos siguientes parten de él', () => {
    const corrected = correctServe(start(), 'B');
    expect(corrected.events.at(-1)).toMatchObject({ type: 'serve_change', team: 'B' });
    expect(serving(corrected)).toBe('B');
    expect(serving(scorePoint(corrected, 'A'))).toBe('A');
    // Indicar el que ya saca no registra nada.
    expect(correctServe(corrected, 'B')).toBe(corrected);
  });

  it('cada cambio sube la revisión', () => {
    const match = play(start(), 'AAB');
    expect(match.revision).toBe(4);
    expect(score(match)).toEqual({ A: 2, B: 1 });
  });
});

describe('tiempos muertos', () => {
  it('pide confirmación por encima del límite y, confirmado, lo registra sin contarlo', () => {
    let match = start();
    expect(timeoutNeedsConfirmation(match, 'A')).toBe(false);
    match = addTimeout(addTimeout(match, 'A'), 'A');
    expect(view(match).state.set!.timeouts).toEqual({ A: 2, B: 0 });
    expect(timeoutNeedsConfirmation(match, 'A')).toBe(true);
    expect(timeoutNeedsConfirmation(match, 'B')).toBe(false);

    const third = addTimeout(match, 'A');
    expect(third.events.at(-1)).toMatchObject({ type: 'timeout', team: 'A' });
    expect(view(third).state.set!.timeouts).toEqual({ A: 2, B: 0 });
  });

  it('se cuentan por set', () => {
    let match = addTimeout(addTimeout(start(), 'A'), 'A');
    match = startNextSet(closeSet(winSet(match, 'A')), 'B');
    expect(timeoutNeedsConfirmation(match, 'A')).toBe(false);
    expect(view(match).state.set!.timeouts).toEqual({ A: 0, B: 0 });
  });
});

describe('deshacer', () => {
  it('devuelve marcador y saque a como estaban, repetidamente', () => {
    const before = play(start(), 'AB');
    const after = play(before, 'AA');
    expect(serving(after)).toBe('A');

    const once = undoLast(after);
    expect(score(once)).toEqual({ A: 2, B: 1 });
    const twice = undoLast(once);
    expect(score(twice)).toEqual(score(before));
    expect(serving(twice)).toBe('B');
    expect(twice.events).toEqual(before.events);
    expect(twice.revision).toBe(after.revision + 2);
  });

  it('no deshace el inicio del set 1', () => {
    const match = start();
    expect(view(match).canUndo).toBe(false);
    expect(undoLast(match)).toBe(match);
  });

  it('deshace un cambio de saque y un tiempo muerto', () => {
    const match = start();
    expect(serving(undoLast(correctServe(match, 'B')))).toBe('A');
    expect(view(undoLast(addTimeout(match, 'B'))).state.set!.timeouts).toEqual({ A: 0, B: 0 });
  });
});

describe('final de set', () => {
  it('no lo cierra sin confirmación y no deja sumar más puntos', () => {
    const won = winSet(start(), 'A');
    expect(score(won)).toEqual({ A: 25, B: 23 });
    expect(view(won).phase).toBe('set_won');
    expect(won.events.at(-1)?.type).toBe('point');
    expect(view(won).state.setsWon).toEqual({ A: 1, B: 0 });
    expect(scorePoint(won, 'B')).toBe(won);
    expect(addTimeout(won, 'B')).toBe(won);
    expect(startNextSet(won, 'B')).toBe(won);
  });

  it('sin confirmar se puede deshacer el punto y seguir anotando', () => {
    const won = winSet(start(), 'A');
    const undone = undoLast(won);
    expect(view(undone).phase).toBe('playing');
    expect(score(scorePoint(undone, 'B'))).toEqual({ A: 24, B: 24 });
  });

  it('al confirmarlo se suma a sus sets y el siguiente empieza con el saque elegido', () => {
    const closed = closeSet(winSet(start(), 'A'));
    expect(closed.events.at(-1)?.type).toBe('set_end');
    expect(view(closed)).toMatchObject({ phase: 'between_sets', nextSet: 2 });
    expect(view(closed).results).toEqual([{ score: { A: 25, B: 23 }, winner: 'A' }]);

    const second = startNextSet(closed, 'B');
    expect(second.events.at(-1)).toMatchObject({
      type: 'set_start',
      payload: { setNumber: 2, score: { A: 0, B: 0 }, serving: 'B', targetPoints: 25 },
    });
    expect(view(second).phase).toBe('playing');
    expect(view(second).state.setsWon).toEqual({ A: 1, B: 0 });
  });

  it('deshacer el inicio del set vuelve a preguntar quién saca', () => {
    const closed = closeSet(winSet(start(), 'A'));
    expect(view(undoLast(startNextSet(closed, 'B'))).phase).toBe('between_sets');
    expect(view(undoLast(closed)).phase).toBe('set_won');
  });
});

describe('fin del partido', () => {
  const playSet = (match: LiveMatch, team: TeamId, points?: number) =>
    closeSet(winSet(match, team, points));

  it('al cerrar el set que decide, termina y no ofrece más sets', () => {
    let match = start({ bestOf: 3 });
    match = startNextSet(playSet(match, 'A'), 'B');
    match = startNextSet(playSet(match, 'B'), 'A');
    // El decisivo de un partido al mejor de 3 es a 15.
    expect(match.events.at(-1)).toMatchObject({ payload: { setNumber: 3, targetPoints: 15 } });
    match = playSet(match, 'A', 15);

    const result = view(match);
    expect(result).toMatchObject({ phase: 'finished', nextSet: null });
    expect(result.state.matchWinner).toBe('A');
    expect(result.results.map((set) => set.score)).toEqual([
      { A: 25, B: 23 },
      { A: 23, B: 25 },
      { A: 15, B: 13 },
    ]);
    expect(startNextSet(match, 'A')).toBe(match);
    expect(scorePoint(match, 'A')).toBe(match);
  });

  it('al mejor de 5 hacen falta tres sets', () => {
    let match = start();
    match = startNextSet(playSet(match, 'B'), 'A');
    match = startNextSet(playSet(match, 'B'), 'A');
    expect(view(match).phase).toBe('playing');
    match = playSet(match, 'B');
    expect(view(match)).toMatchObject({ phase: 'finished' });
    expect(view(match).state.setsWon).toEqual({ A: 0, B: 3 });
  });
});

describe('estado de envío', () => {
  it('cuenta lo registrado y lo deshecho desde el último envío confirmado', () => {
    const match = play(start(), 'AAB');
    expect(unsentChanges(match)).toBe(4);

    const sent = markSent(match, match);
    expect(sent.sent).toEqual({ revision: 4, eventIds: match.events.map((e) => e.id) });
    expect(unsentChanges(sent)).toBe(0);
    expect(unsentChanges(play(sent, 'BBB'))).toBe(3);
    expect(unsentChanges(undoLast(sent))).toBe(1);
  });

  it('una confirmación antigua no pisa a otra más nueva', () => {
    const old = play(start(), 'A');
    const newer = play(old, 'B');
    const sent = markSent(newer, newer);
    expect(markSent(sent, old)).toBe(sent);
    // Lo confirmado puede ser anterior a lo que ya hay.
    expect(unsentChanges(markSent(newer, old))).toBe(1);
  });
});

describe('nube y relevo', () => {
  it('nace con un secreto de edición propio, sin código y con el control', () => {
    const match = start();
    expect(isEditKey(match.cloud.editKey)).toBe(true);
    expect(start().cloud.editKey).not.toBe(match.cloud.editKey);
    expect(match.cloud).toMatchObject({ code: null, lost: null });
    expect(hasUnsentChanges(match)).toBe(true);
  });

  it('el secreto y el control no se envían a la nube', () => {
    const cloud = toCloudMatch(withReadCode(start(), 'K7M2QX'));
    expect(cloud).not.toHaveProperty('cloud');
    expect(JSON.stringify(cloud)).not.toContain('K7M2QX');
  });

  it('guardar el código no cambia la revisión ni lo pendiente', () => {
    const match = start();
    const coded = withReadCode(match, 'K7M2QX');
    expect(coded.cloud.code).toBe('K7M2QX');
    expect(coded.revision).toBe(match.revision);
    expect(withReadCode(coded, 'K7M2QX')).toBe(coded);
  });

  it('al perder el control cuenta lo que se descarta', () => {
    const played = play(start(), 'AB');
    const match = markSent(played, played);
    const discarding = loseControl(play(match, 'AA'));
    expect(discarding.cloud.lost).toEqual({ discarded: 2 });
    expect(discarding.events).toEqual(match.events);
    expect(score(discarding)).toEqual({ A: 1, B: 1 });
    expect(loseControl(undoLast(match)).cloud.lost).toEqual({ discarded: 1 });
    const lost = loseControl(match);
    expect(lost.cloud.lost).toEqual({ discarded: 0 });
    expect(loseControl(lost)).toBe(lost);
  });

  it('al tomar el control se sigue desde la nube, con todo enviado', () => {
    const cloudMatch = play(start(), 'ABA');
    const match = fromCloudRecord(cloudMatch.id, cloudMatch.cloud.editKey, {
      code: 'K7M2QX',
      match: toCloudMatch(cloudMatch),
    });
    expect(match.events).toEqual(cloudMatch.events);
    expect(match.revision).toBe(cloudMatch.revision);
    expect(match.cloud).toEqual({ editKey: cloudMatch.cloud.editKey, code: 'K7M2QX', lost: null });
    expect(hasUnsentChanges(match)).toBe(false);
    expect(score(scorePoint(match, 'B'))).toEqual({ A: 2, B: 2 });
    expect(hasUnsentChanges(scorePoint(match, 'B'))).toBe(true);
  });
});

describe('primer punto del siguiente set', () => {
  const closed = () => closeSet(winSet(start(), 'A'), at('18:20:00.000'));

  it('lo empieza, sin elegir saque, con la misma hora', () => {
    const match = scorePoint(closed(), 'A', at('18:23:00.000'));
    expect(match.events.at(-2)).toMatchObject({
      type: 'set_start',
      recordedAt: '2026-12-09T18:23:00.000Z',
      // Por turno, el contrario al que sacó primero en el set anterior.
      payload: { setNumber: 2, serving: 'B' },
    });
    expect(score(match)).toEqual({ A: 1, B: 0 });
    expect(serving(match)).toBe('A');
  });

  it('se deshace con un solo toque', () => {
    const before = closed();
    const undone = undoLast(scorePoint(before, 'B', at('18:23:00.000')));
    expect(undone.events).toEqual(before.events);
    expect(view(undone).phase).toBe('between_sets');
  });

  it('si se ha elegido el saque antes, deshacer solo quita el punto', () => {
    const started = startNextSet(closed(), 'A', at('18:22:00.000'));
    const undone = undoLast(scorePoint(started, 'B', at('18:23:00.000')));
    expect(undone.events).toEqual(started.events);
  });
});

describe('cuentas atrás', () => {
  it('cuenta 30 segundos desde el tiempo muerto, hasta que se anota un punto', () => {
    const match = addTimeout(start(), 'B', at('18:10:00.000'));
    expect(timeoutCountdown(match)).toMatchObject({
      team: 'B',
      endsAt: at('18:10:30.000').getTime(),
    });
    expect(timeoutCountdown(scorePoint(match, 'A'))).toBeNull();
    expect(timeoutCountdown(undoLast(match))).toBeNull();
  });

  it('cuenta 3 minutos al cerrar un set, hasta que empieza el siguiente', () => {
    const closed = closeSet(winSet(start(), 'A'), at('18:20:00.000'));
    expect(setBreakCountdown(closed)?.endsAt).toBe(at('18:23:00.000').getTime());
    expect(setBreakCountdown(startNextSet(closed, 'B'))).toBeNull();
    expect(setBreakCountdown(scorePoint(closed, 'A'))).toBeNull();
    expect(setBreakCountdown(start())).toBeNull();
  });

  it('no hay descanso al terminar el partido', () => {
    let match = start({ bestOf: 3 });
    match = closeSet(winSet(match, 'A'));
    match = closeSet(winSet(startNextSet(match, 'B'), 'A'));
    expect(view(match).phase).toBe('finished');
    expect(setBreakCountdown(match)).toBeNull();
  });

  it('se escribe como mm:ss', () => {
    expect(formatCountdown(30_000)).toBe('00:30');
    expect(formatCountdown(29_001)).toBe('00:30');
    expect(formatCountdown(180_000)).toBe('03:00');
    expect(formatCountdown(-5)).toBe('00:00');
  });
});
