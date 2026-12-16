// Imágenes sintéticas para probar la paleta de un escudo.
import type { Pixels } from './logo-palette';

type Rgba = readonly [number, number, number, number];

export const TRANSPARENT: Rgba = [0, 0, 0, 0];

export function rgba(hex: string, alpha = 255): Rgba {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255, alpha];
}

/** Una imagen de `size` × `size` con el color que diga `paint` en cada punto (x e y de 0 a 1). */
export function image(size: number, paint: (x: number, y: number) => Rgba, height = size): Pixels {
  const data = new Uint8ClampedArray(size * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < size; x++) {
      data.set(paint((x + 0.5) / size, (y + 0.5) / height), (y * size + x) * 4);
    }
  }
  return { width: size, height, data };
}

/** Ruido fijo de ± `amount` por canal, como el de un JPEG. */
export function noisy(color: Rgba, x: number, y: number, amount = 6): Rgba {
  const noise = (seed: number) => Math.round((Math.sin(seed * 12.9898 + x * 78.233 + y * 37.719) * 43758.5453) % 1 * amount);
  const clamp = (value: number) => Math.min(255, Math.max(0, value));
  return [clamp(color[0] + noise(1)), clamp(color[1] + noise(2)), clamp(color[2] + noise(3)), color[3]];
}

/** Silueta de escudo: un rectángulo que acaba en punta, con el borde suavizado. */
export function insideShield(x: number, y: number): number {
  const side = Math.min(x - 0.1, 0.9 - x);
  const top = y - 0.05;
  const bottom = y < 0.6 ? 1 : (0.95 - y) / 0.35 - Math.abs(x - 0.5) / 0.4;
  const edge = Math.min(side * 40, top * 40, bottom * 10);
  return Math.min(1, Math.max(0, edge));
}
