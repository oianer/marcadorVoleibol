// Conversión entre `#rrggbb` y HSV para el selector de color propio (D6 de `ajustes-anotar-y-color`).

/** Tono de 0 a 360; saturación y brillo de 0 a 1. */
export interface Hsv {
  readonly h: number;
  readonly s: number;
  readonly v: number;
}

/** `#rrggbb` en minúsculas a partir de `#RRGGBB`, `RRGGBB`, `#RGB` o `RGB`; `null` si no es válido. */
export function parseHex(text: string): string | null {
  const digits = text.trim().replace(/^#/, '');
  if (/^[0-9a-f]{6}$/i.test(digits)) return `#${digits.toLowerCase()}`;
  if (/^[0-9a-f]{3}$/i.test(digits)) {
    return `#${[...digits.toLowerCase()].map((digit) => digit + digit).join('')}`;
  }
  return null;
}

/** Un `#rrggbb` en HSV. Con gris (sin saturación) el tono es 0. */
export function hexToHsv(hex: string): Hsv {
  const normalized = parseHex(hex) ?? '#000000';
  const [r, g, b] = [1, 3, 5].map((start) => parseInt(normalized.slice(start, start + 2), 16) / 255) as [
    number,
    number,
    number,
  ];
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let h = 0;
  if (delta > 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : delta / max, v: max };
}

/** Un HSV en `#rrggbb`; los valores fuera de rango se ajustan. */
export function hsvToHex({ h, s, v }: Hsv): string {
  const hue = (((h % 360) + 360) % 360) / 60;
  const sat = clamp(s);
  const val = clamp(v);
  const chroma = val * sat;
  const x = chroma * (1 - Math.abs((hue % 2) - 1));
  const [r, g, b] =
    hue < 1
      ? [chroma, x, 0]
      : hue < 2
        ? [x, chroma, 0]
        : hue < 3
          ? [0, chroma, x]
          : hue < 4
            ? [0, x, chroma]
            : hue < 5
              ? [x, 0, chroma]
              : [chroma, 0, x];
  const m = val - chroma;
  return `#${[r, g, b]
    .map((channel) =>
      Math.round((channel + m) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}
