// Qué archivos se admiten como escudo y a qué tamaño se guardan (D9).

export const MAX_LOGO_BYTES = 10 * 1024 * 1024;
export const LOGO_MAX_SIDE = 1024;
/** Las imágenes de la portada pueden ocuparla entera (P2). */
export const COVER_IMAGE_MAX_SIDE = 1920;

export type LogoFileType = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/svg+xml';

/**
 * Tipo según el contenido, sin fiarse del nombre; `null` si no es ninguno de los admitidos.
 * Que además se pueda abrir lo comprueba quien lo decodifica.
 */
export function logoFileType(bytes: Uint8Array): LogoFileType | null {
  const has = (signature: readonly number[], at = 0) =>
    signature.every((byte, index) => bytes[at + index] === byte);

  if (has([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (has([0xff, 0xd8, 0xff])) return 'image/jpeg';
  // «RIFF», cuatro bytes de longitud y «WEBP».
  if (has([0x52, 0x49, 0x46, 0x46]) && has([0x57, 0x45, 0x42, 0x50], 8)) return 'image/webp';

  // El decodificador quita la marca de orden de bytes, si la hay.
  const text = new TextDecoder().decode(bytes).trimStart();
  return text.startsWith('<') && /<(?:[\w-]+:)?svg[\s/>]/.test(text) ? 'image/svg+xml' : null;
}

/**
 * Tamaño del PNG: el lado largo no pasa de `maxSide`. Un dibujo vectorial se amplía hasta él;
 * una imagen de mapa de bits no se amplía.
 */
export function logoSize(
  width: number,
  height: number,
  vector: boolean,
  maxSide = LOGO_MAX_SIDE,
): { readonly width: number; readonly height: number } {
  // Un SVG puede no declarar ningún tamaño.
  if (vector && !(width > 0 && height > 0)) {
    return { width: maxSide, height: maxSide };
  }
  const toMax = maxSide / Math.max(width, height);
  const scale = vector ? toMax : Math.min(1, toMax);
  const side = (value: number) => Math.max(1, Math.round(value * scale));
  return { width: side(width), height: side(height) };
}
