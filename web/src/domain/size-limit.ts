// Peso máximo del vídeo: cómo se escribe y cómo se dice. Lo que pesará y cuánto se notará lo calcula
// Python (D7); aquí, solo pasar de texto a bytes y de bytes a texto. Función pura.

/** Las que usa Windows: 1 GB son 1024 MB. */
export const SIZE_UNITS = ['MB', 'GB'] as const;
export type SizeUnit = (typeof SIZE_UNITS)[number];

const MB = 1024 ** 2;
const BYTES: Record<SizeUnit, number> = { MB, GB: 1024 * MB };
/** Más de lo que cabe en un disco; evita cifras que dejan de ser enteras. */
const MAX_BYTES = 1024 ** 5;

export type SizeLimitInput =
  | { readonly kind: 'empty' }
  | { readonly kind: 'invalid'; readonly message: string }
  | { readonly kind: 'valid'; readonly bytes: number };

/** Lo escrito en el campo: `2`, `2,5` o `2.5`, en la unidad elegida. Vacío es «sin peso máximo». */
export function readSizeLimit(text: string, unit: SizeUnit): SizeLimitInput {
  const trimmed = text.trim();
  if (trimmed === '') return { kind: 'empty' };
  if (!/^\d+(?:[.,]\d+)?$/.test(trimmed)) {
    return { kind: 'invalid', message: 'El peso máximo tiene que ser un número, por ejemplo 2 o 1,5.' };
  }
  const bytes = Math.floor(Number(trimmed.replace(',', '.')) * BYTES[unit]);
  if (bytes <= 0) return { kind: 'invalid', message: 'El peso máximo tiene que ser mayor que cero.' };
  if (bytes > MAX_BYTES) return { kind: 'invalid', message: 'Ese peso máximo es demasiado grande.' };
  return { kind: 'valid', bytes };
}

/** Lo que se escribe en el campo para volver a ver un peso guardado: hasta dos decimales. */
export function sizeToText(bytes: number, unit: SizeUnit): string {
  const value = Math.round((bytes / BYTES[unit]) * 100) / 100;
  return String(value).replace('.', ',');
}

/** La unidad en la que se lee mejor un peso: GB desde 1 GB. */
export function bestUnit(bytes: number): SizeUnit {
  return bytes >= BYTES.GB ? 'GB' : 'MB';
}

/** `1,9 GB`, como lo dice Windows y como lo dice el aviso de espacio. */
export function formatSize(bytes: number): string {
  const unit = bestUnit(bytes);
  return `${(bytes / BYTES[unit]).toFixed(1).replace('.', ',')} ${unit}`;
}
