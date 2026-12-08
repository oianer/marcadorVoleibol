// Proyectos para las pruebas de exportación e importación y para los paquetes de `fixtures/`.
import { createDesign, createProject } from '../domain/create-project';
import type { MatchEvent, Project, TeamId, TeamLogo } from '../domain/project';
import type { ExportOptions } from './export-project';

const RECORDED_AT = '2026-12-07T18:30:00.000Z';

const logo = (base64: string, width: number, height: number): TeamLogo => ({
  png: Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)),
  width,
  height,
});

/** Un círculo amarillo y un óvalo blanco. */
const LOGOS = {
  A: logo(
    'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAOklEQVR42mNgwAL+X2f4jw0zEAK4NBJlELGasRpCqmYMQygygFzNcENGDaCCAQOfDqiSlKmSmcjNzgAqC00vCpIYLAAAAABJRU5ErkJggg==',
    16,
    16,
  ),
  B: logo(
    'iVBORw0KGgoAAAANSUhEUgAAAAwAAAAQCAYAAAAiYZ4HAAAAL0lEQVR42mNgQAP/0QADPvAfByBJMVZN/4kE5Gn4TyIYmRpoHw9kJQ2yEh+xyRsALXlNz1MGZdoAAAAASUVORK5CYII=',
    12,
    16,
  ),
};

/** Medida aproximada de los textos, la misma en cualquier equipo, y fecha fija. */
export const SAMPLE_OPTIONS: ExportOptions = {
  measure: (text) => text.length * 0.5,
  now: new Date('2026-12-07T20:00:00Z'),
  reduceLogos: async (teams) => teams,
};

/** Siempre el mismo: con escudos, dos diseños y todos los tipos de evento. Apto para vídeo. */
export function sampleProject(): Project {
  const base = createProject({ name: 'Final', date: '2026-12-07' }, new Date(RECORDED_AT));
  let count = 0;
  const common = (videoTimeMs: number, id = ++count) => ({
    id: uuid(id),
    videoTimeMs,
    recordedAt: RECORDED_AT,
  });
  const point = (team: TeamId, time: number): MatchEvent => ({
    ...common(time),
    type: 'point',
    team,
    payload: {},
  });
  const serve = (team: TeamId, time: number): MatchEvent => ({
    ...common(time),
    type: 'serve_change',
    team,
    payload: {},
  });
  const setStart = (setNumber: number, serving: TeamId, time: number): MatchEvent => ({
    ...common(time),
    type: 'set_start',
    payload: {
      setNumber,
      score: { A: 0, B: 0 },
      serving,
      timeouts: { A: 0, B: 0 },
      targetPoints: 25,
      minLead: 2,
      maxTimeouts: 2,
    },
  });

  return {
    ...base,
    id: uuid(0xa0),
    match: {
      ...base.match,
      competition: 'Liga «Ñandú» & Cía.',
      category: 'Sénior',
      videoDurationMs: 60_000,
    },
    teams: {
      A: { ...base.teams.A, name: 'CV Ñuñoa', abbreviation: 'ÑUÑ', logo: LOGOS.A },
      B: {
        ...base.teams.B,
        name: 'Los <Tigres>',
        abbreviation: 'TIG',
        shortName: 'Tigres',
        logo: LOGOS.B,
      },
    },
    initialState: {
      ...base.initialState,
      setNumber: 2,
      previousSets: { kind: 'results', results: [{ A: 20, B: 25 }] },
    },
    events: [
      setStart(2, 'A', 2000),
      point('A', 10_000),
      point('B', 18_500),
      // Simultáneos: solo llega a verse el segundo.
      point('B', 25_033),
      point('A', 25_033),
      // Con identificador propio, para no cambiar los demás: `match-v1.zip` no lo tiene.
      { ...common(27_000, 0xe1), type: 'timeout', team: 'A', payload: {} },
      serve('B', 30_000),
      { ...common(35_000), type: 'score_correction', payload: { score: { A: 24, B: 22 } } },
      point('A', 40_000),
      { ...common(40_000), type: 'set_end', payload: {} },
      setStart(3, 'B', 45_000),
      // No cambia nada.
      serve('B', 47_000),
      // Va y vuelve: el marcador de 45 s se repite en 50 s.
      serve('A', 48_000),
      serve('B', 50_000),
      // Ya no se ve.
      point('A', 58_000),
    ],
    overlay: { start: 'first_set_start', endMs: 55_000 },
    designs: [
      { ...createDesign('Marcador'), id: uuid(0xd1) },
      {
        ...createDesign('Compacto'),
        id: uuid(0xd2),
        layout: 'compact',
        nameStyle: 'abbreviation',
        opacity: 0.9,
        border: { width: 2, color: '#ffffff' },
        position: { anchor: 'bottom-right', offsetX: 2.5, offsetY: 5 },
        scale: 1.25,
      },
    ],
    activeDesignId: uuid(0xd2),
  };
}

/** El mismo, con un tiempo pendiente, uno negativo y uno desordenado, y sin escudos. */
export function incompleteProject(): Project {
  const project = sampleProject();
  const times = new Map([
    [0, -500],
    [2, null],
    [3, 9000],
  ]);
  return {
    ...project,
    id: uuid(0xa1),
    match: { ...project.match, name: 'Sin completar', videoDurationMs: null },
    teams: { A: { ...project.teams.A, logo: null }, B: { ...project.teams.B, logo: null } },
    events: project.events.map((event, index) => {
      const time = times.get(index);
      return time === undefined ? event : { ...event, videoTimeMs: time };
    }),
  };
}

function uuid(number: number): string {
  return `00000000-0000-4000-8000-${number.toString(16).padStart(12, '0')}`;
}
