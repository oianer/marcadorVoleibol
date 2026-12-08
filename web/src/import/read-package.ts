// Lee y valida un paquete por completo, sin guardar nada. `overlay/` no se usa: se deriva del resto.
import { SCHEMA_VERSION, type TeamFile } from '../domain/package-format';
import type { Project, Team, TeamLogo } from '../domain/project';
import { LOGO_MAX_SIDE, logoFileType } from '../domain/team-logo';
import { migrate } from './migrations';
import { PackageError } from './package-error';
import { parseProjectFile, parseScoreboardFile } from './project-parser';
import { openZip, type ZipReader } from './zip-reader';

/** Descomprimidos, los archivos que se leen; de sobra para dos escudos y miles de eventos. */
export const MAX_PACKAGE_BYTES = 50 * 1024 * 1024;

export type PackageResult =
  | { readonly ok: true; readonly project: Project }
  | { readonly ok: false; readonly error: string };

export async function readPackage(
  file: Blob,
  maxBytes = MAX_PACKAGE_BYTES,
): Promise<PackageResult> {
  try {
    return { ok: true, project: await read(await openZip(file, maxBytes)) };
  } catch (error) {
    if (error instanceof PackageError) return { ok: false, error: error.message };
    console.error('No se ha podido leer el paquete', error);
    return { ok: false, error: 'No se ha podido leer el archivo.' };
  }
}

async function read(zip: ZipReader): Promise<Project> {
  const version = await readVersion(zip);
  const raw = migrate(
    {
      project: await readJson(zip, 'project.json'),
      scoreboard: await readJson(zip, 'design/scoreboard.json'),
    },
    version,
  );
  const { teams, ...project } = parseProjectFile(raw.project);
  const { designs } = parseScoreboardFile(raw.scoreboard, project.activeDesignId);
  return {
    ...project,
    teams: { A: await readTeam(zip, teams.A), B: await readTeam(zip, teams.B) },
    designs,
  };
}

/** Se mira antes que nada: el resto de un paquete más nuevo puede ser irreconocible. */
async function readVersion(zip: ZipReader): Promise<number> {
  const file = (await readJson(zip, 'metadata/version.json')) as { schema_version?: unknown } | null;
  const version = file?.schema_version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new PackageError('El paquete no indica una versión válida.');
  }
  if (version > SCHEMA_VERSION) {
    throw new PackageError(
      'El paquete se creó con una versión posterior de VolleyScore Studio y hace falta una ' +
        'aplicación más reciente. Recarga la página para actualizarla.',
    );
  }
  return version;
}

async function readJson(zip: ZipReader, name: string): Promise<unknown> {
  const bytes = await readRequired(zip, name);
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new PackageError(`El archivo ${name} del paquete está dañado.`);
  }
}

async function readRequired(zip: ZipReader, name: string): Promise<Uint8Array<ArrayBuffer>> {
  const bytes = await zip.read(name);
  if (!bytes) {
    throw new PackageError(
      `No es un proyecto de VolleyScore o está incompleto: falta el archivo ${name}.`,
    );
  }
  return bytes;
}

async function readTeam(zip: ZipReader, team: TeamFile): Promise<Team> {
  return { ...team, logo: team.logo && (await readLogo(zip, team.logo)) };
}

async function readLogo(
  zip: ZipReader,
  { file, width, height }: NonNullable<TeamFile['logo']>,
): Promise<TeamLogo> {
  const png = await readRequired(zip, file);
  // Las dimensiones de un PNG van tras la firma y la cabecera del primer bloque.
  const header = new DataView(png.buffer);
  const valid =
    logoFileType(png) === 'image/png' &&
    png.length >= 24 &&
    header.getUint32(16) === width &&
    header.getUint32(20) === height &&
    Math.max(width, height) <= LOGO_MAX_SIDE;
  if (!valid) throw new PackageError(`El escudo ${file} del paquete no es válido.`);
  return { png, width, height };
}
