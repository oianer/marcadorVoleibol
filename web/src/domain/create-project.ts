import type {
  BestOf,
  MatchInfo,
  MatchRules,
  Project,
  ScoreboardDesign,
  SetRules,
  Team,
  TeamColors,
} from './project';
import { NEW_PROJECT_PRESENTATION } from './presentation';

export type NewProject = Pick<MatchInfo, 'name'> &
  Partial<Pick<MatchInfo, 'date' | 'competition' | 'category' | 'time' | 'venue' | 'note'>>;

/** Nombre provisional de un proyecto nuevo, que se cambia en la sección Partido. */
export const UNTITLED_NAME = 'Partido sin nombre';

/** Los de un proyecto nuevo, que se cambian en la sección Equipos. */
export const DEFAULT_TEAM_NAMES = { A: 'Equipo A', B: 'Equipo B' } as const;

/** Los colores de los equipos de un proyecto nuevo. */
export const DEFAULT_TEAM_COLORS: Readonly<Record<'A' | 'B', TeamColors>> = {
  A: { primary: '#1d4ed8', secondary: '#1e3a8a', text: '#ffffff' },
  B: { primary: '#b91c1c', secondary: '#7f1d1d', text: '#ffffff' },
};

/** Crea un proyecto con los valores por defecto. Lanza un error si falta el nombre. */
export function createProject(input: NewProject, now = new Date()): Project {
  const name = input.name.trim();
  if (!name) throw new Error('El nombre del partido es obligatorio.');

  const timestamp = now.toISOString();
  const design = createDesign('Marcador');
  return {
    id: crypto.randomUUID(),
    createdAt: timestamp,
    updatedAt: timestamp,
    match: {
      name,
      date: input.date ?? '',
      competition: input.competition ?? '',
      category: input.category ?? '',
      time: input.time ?? '',
      venue: input.venue ?? '',
      note: input.note ?? '',
      videoDurationMs: null,
    },
    teams: {
      A: createTeam(DEFAULT_TEAM_NAMES.A, 'A', DEFAULT_TEAM_COLORS.A),
      B: createTeam(DEFAULT_TEAM_NAMES.B, 'B', DEFAULT_TEAM_COLORS.B),
    },
    rules: { bestOf: 5, sets: defaultSetRules(5) },
    initialState: {
      setNumber: 1,
      previousSets: { kind: 'results', results: [] },
      score: { A: 0, B: 0 },
      serving: 'A',
      timeouts: { A: 0, B: 0 },
    },
    events: [],
    overlay: { start: 'video_start', endMs: null },
    designs: [design],
    activeDesignId: design.id,
    presentation: NEW_PROJECT_PRESENTATION,
  };
}

const STANDARD_SET: SetRules = { targetPoints: 25, minLead: 2, maxTimeouts: 2 };

/**
 * 25 puntos, diferencia de 2 y 2 tiempos muertos; el set decisivo, a 15. En un amistoso, una sola
 * regla común, sin set decisivo (D1).
 */
export function defaultSetRules(bestOf: BestOf): SetRules[] {
  if (bestOf === 'friendly') return [STANDARD_SET];
  return Array.from({ length: bestOf }, (_, index) =>
    index === bestOf - 1 ? { ...STANDARD_SET, targetPoints: 15 } : STANDARD_SET,
  );
}

/**
 * Cambia el formato conservando las reglas ya puestas: las de los sets que no deciden siguen en su
 * posición y las del decisivo pasan al nuevo decisivo. Un amistoso conserva como común la del primer
 * set y, al dejar de serlo, la común pasa a los sets que no deciden (D5). «Jugar todos los sets» se
 * conserva entre 3 y 5 y se pierde al pasar a un amistoso.
 */
export function withBestOf(rules: MatchRules, bestOf: BestOf): MatchRules {
  if (bestOf === rules.bestOf) return rules;
  if (bestOf === 'friendly') return { bestOf, sets: [rules.sets[0] ?? STANDARD_SET] };
  const from = rules.bestOf;
  const sets = defaultSetRules(bestOf).map((byDefault, index) => {
    if (from === 'friendly') return index === bestOf - 1 ? byDefault : (rules.sets[0] ?? byDefault);
    if (index === bestOf - 1) return rules.sets[from - 1] ?? byDefault;
    return (index < from - 1 ? rules.sets[index] : undefined) ?? byDefault;
  });
  return withPlayAllSets({ bestOf, sets }, rules.playAllSets === true);
}

/** Activa o quita «Jugar todos los sets» (T1). Desactivada, la clave falta; un amistoso nunca la lleva. */
export function withPlayAllSets({ bestOf, sets }: MatchRules, enabled: boolean): MatchRules {
  return enabled && bestOf !== 'friendly' ? { bestOf, sets, playAllSets: true } : { bestOf, sets };
}

export function createDesign(name: string): ScoreboardDesign {
  return {
    id: crypto.randomUUID(),
    name,
    layout: 'horizontal',
    nameStyle: 'abbreviation',
    visible: {
      name: { A: true, B: true },
      logo: { A: true, B: true },
      score: true,
      setsWon: true,
      serve: true,
      timeouts: true,
      timeoutNotice: true,
      previousSets: false,
    },
    colors: { primary: '#1e293b', secondary: '#f59e0b', background: '#0f172a', text: '#ffffff' },
    useTeamColors: true,
    fontFamily: 'Barlow Condensed',
    sizes: { score: 48, name: 36, logo: 48 },
    opacity: 1,
    border: { width: 0, color: '#ffffff' },
    radius: 8,
    gap: 8,
    finish: 'broadcast',
    position: { anchor: 'top-left', offsetX: 2, offsetY: 4 },
    scale: 1,
  };
}

function createTeam(name: string, abbreviation: string, colors: TeamColors): Team {
  return { name, abbreviation, shortName: '', colors, logo: null, players: [] };
}
