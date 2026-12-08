// Adaptan al esquema actual los paquetes de versiones anteriores (D7).
import { SCHEMA_VERSION } from '../domain/package-format';

/** Contenido de los archivos de origen, aún sin validar. */
export interface RawPackage {
  readonly project: unknown;
  readonly scoreboard: unknown;
}

/** Lleva un paquete de una versión a la siguiente. No debe dar por hecho que sea correcto. */
export type Migration = (raw: RawPackage) => RawPackage;

/** La primera lleva de la versión 1 a la 2, y así sucesivamente. */
const MIGRATIONS: readonly Migration[] = [];

export function migrate(
  raw: RawPackage,
  from: number,
  migrations = MIGRATIONS,
  to = SCHEMA_VERSION,
): RawPackage {
  return migrations.slice(from - 1, to - 1).reduce((current, step) => step(current), raw);
}
