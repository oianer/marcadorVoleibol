// Contenido de los archivos del ZIP (D7). Documentado en docs/formato-proyecto.md.
import type { Color, Milliseconds, PerTeam, Project, ScoreboardDesign, Team, Timestamp } from './project';

/** La que se sabe leer. Al exportar se usa `packageVersion`. */
export const SCHEMA_VERSION = 4;

/** Lo que no es un amistoso se escribe igual que en la versión 3. */
const SCHEMA_VERSION_WITHOUT_FRIENDLY = 3;

/**
 * Versión con que se escribe un proyecto (D6): la 4 solo si es un amistoso o tiene un fin del
 * partido; si no, la 3, que tiene el mismo contenido y la siguen abriendo las versiones anteriores.
 */
export function packageVersion({ rules, events }: Pick<Project, 'rules' | 'events'>): number {
  const friendly = rules.bestOf === 'friendly' || events.some(({ type }) => type === 'match_end');
  return friendly ? SCHEMA_VERSION : SCHEMA_VERSION_WITHOUT_FRIENDLY;
}

export const LOGO_FILES = {
  A: 'assets/team_a_logo.png',
  B: 'assets/team_b_logo.png',
} as const;

/** `project.json`: el proyecto, con los escudos y los diseños en sus propios archivos. */
export type ProjectFile = Omit<Project, 'teams' | 'designs'> & {
  readonly teams: PerTeam<TeamFile>;
};

export type TeamFile = Omit<Team, 'logo'> & {
  readonly logo: {
    readonly file: (typeof LOGO_FILES)[keyof typeof LOGO_FILES];
    readonly width: number;
    readonly height: number;
  } | null;
};

/** `design/scoreboard.json` */
export interface ScoreboardFile {
  readonly designs: readonly ScoreboardDesign[];
}

/** `overlay/timeline.json`: derivado; lo único que necesita el renderer (D1). */
export interface TimelineFile {
  readonly renderable: boolean;
  /** Por qué no es apto para vídeo; vacío si lo es. */
  readonly problems: readonly string[];
  /** Tamaño de todos los SVG, en unidades de diseño. */
  readonly size: { readonly width: number; readonly height: number };
  readonly position: ScoreboardDesign['position'];
  readonly scale: number;
  /** En orden de tiempo. Antes del primero no se ve el marcador. */
  readonly states: readonly TimelineState[];
  /** Cuándo desaparece; `null`: al final del vídeo. */
  readonly endMs: Milliseconds | null;
  /** Pantallas antes de la grabación (F1); sin ninguna si no hay presentación. */
  readonly intro: IntroFile;
  /** SHA-256 en hexadecimal de los archivos de los que deriva. */
  readonly sources: {
    readonly 'project.json': string;
    readonly 'design/scoreboard.json': string;
  };
}

export interface IntroFile {
  /** Alrededor de las pantallas si el vídeo no es 16:9. */
  readonly background: Color;
  /** En orden. Cada una mide `INTRO_SIZE`. */
  readonly screens: readonly IntroScreenFile[];
}

export interface IntroScreenFile {
  /** Ruta en el ZIP, p. ej. `overlay/intro/0001.svg`. */
  readonly frame: string;
  readonly durationMs: Milliseconds;
}

/** De todas las pantallas de la presentación, en unidades de diseño. */
export const INTRO_SIZE = { width: 1920, height: 1080 } as const;

export interface TimelineState {
  readonly fromMs: Milliseconds;
  /** Ruta en el ZIP, p. ej. `overlay/frames/0001.svg`. */
  readonly frame: string;
}

/** `metadata/version.json` */
export interface VersionFile {
  readonly schema_version: number;
  readonly application: string;
  readonly version: string;
  readonly createdAt: Timestamp;
}
