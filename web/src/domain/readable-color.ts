/** Blanco o negro, el que mejor se lee sobre un color `#rrggbb`. */
export function readableTextColor(background: string): '#000000' | '#ffffff' {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(background);
  if (!match) return '#ffffff';
  const [r, g, b] = [match[1], match[2], match[3]].map((part) => {
    const channel = parseInt(part!, 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Contraste con el blanco, (1.05) / (L + 0.05), frente al contraste con el negro, (L + 0.05) / 0.05.
  return luminance > 0.179 ? '#000000' : '#ffffff';
}
