// Contenido de los archivos del ZIP (D7). Documentado en docs/formato-proyecto.md.
import type {
  Color,
  CoverDesign,
  CoverScreen,
  Milliseconds,
  PerTeam,
  Presentation,
  Project,
  ScoreboardDesign,
  Team,
  Timestamp,
} from './project';

/** La que se sabe leer. Al exportar se usa `packageVersion`. */
export const SCHEMA_VERSION = 5;

/** Desde qué versión existe cada cosa que puede usar un proyecto (P5). */
const VERSION_OF = {
  /** Todo lo anterior al amistoso. */
  base: 3,
  /** Amistoso y fin del partido (D6 de `partido-amistoso`). */
  friendly: 4,
  /** Portada personalizada: `presentation.cover.design`. */
  coverDesign: 5,
} as const;

/**
 * Versión con que se escribe un proyecto (D6, P5): la más baja con todo lo que usa, para que las
 * versiones anteriores sigan abriendo lo que entienden.
 */
export function packageVersion({
  rules,
  events,
  presentation,
}: Pick<Project, 'rules' | 'events' | 'presentation'>): number {
  const friendly = rules.bestOf === 'friendly' || events.some(({ type }) => type === 'match_end');
  return Math.max(
    VERSION_OF.base,
    friendly ? VERSION_OF.friendly : 0,
    presentation.cover.design ? VERSION_OF.coverDesign : 0,
  );
}

export const LOGO_FILES = {
  A: 'assets/team_a_logo.png',
  B: 'assets/team_b_logo.png',
} as const;

/** Las imágenes de la portada (P2). El identificador solo lleva minúsculas, cifras y guiones. */
export function coverImageFile(id: string): CoverImagePath {
  return `assets/cover/${id}.png`;
}

export type CoverImagePath = `assets/cover/${string}.png`;

/** `project.json`: el proyecto, con escudos, imágenes y diseños en sus propios archivos. */
export type ProjectFile = Omit<Project, 'teams' | 'designs' | 'presentation'> & {
  readonly teams: PerTeam<TeamFile>;
  readonly presentation: PresentationFile;
};

/** Una imagen PNG del paquete y sus medidas. */
export interface ImageFile<Path extends string = string> {
  readonly file: Path;
  readonly width: number;
  readonly height: number;
}

export type TeamFile = Omit<Team, 'logo'> & {
  readonly logo: ImageFile<(typeof LOGO_FILES)[keyof typeof LOGO_FILES]> | null;
};

export type PresentationFile = Omit<Presentation, 'cover'> & {
  readonly cover: Omit<CoverScreen, 'design'> & { readonly design?: CoverDesignFile };
};

export type CoverDesignFile = Omit<CoverDesign, 'images'> & {
  readonly images: Readonly<Record<string, ImageFile<CoverImagePath>>>;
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
  /** Imágenes a pantalla completa encima de la grabación, como la portada (P4). Falta si no hay. */
  readonly layers?: readonly LayerFile[];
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
  /** Sin fondo: detrás y alrededor se ve el primer fotograma de la grabación (P3). Falta si no. */
  readonly transparent?: true;
}

/** Encima de la grabación y del marcador, en tiempos de la grabación, con fundido de entrada y salida. */
export interface LayerFile {
  /** Ruta en el ZIP, p. ej. `overlay/layers/0001.svg`, de `INTRO_SIZE`. */
  readonly frame: string;
  readonly fromMs: Milliseconds;
  /** Sin incluirlo. */
  readonly toMs: Milliseconds;
  readonly fadeMs: Milliseconds;
}

/** De todas las pantallas de la presentación, en unidades de diseño. */
export const INTRO_SIZE = { width: 1920, height: 1080 } as const;

export interface TimelineState {
  readonly fromMs: Milliseconds;
  /** Ruta en el ZIP, p. ej. `overlay/frames/0001.svg`; `null`: no se ve, porque la portada está encima. */
  readonly frame: string | null;
}

/** `metadata/version.json` */
export interface VersionFile {
  readonly schema_version: number;
  readonly application: string;
  readonly version: string;
  readonly createdAt: Timestamp;
}
