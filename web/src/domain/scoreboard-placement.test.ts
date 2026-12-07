import { describe, expect, it } from 'vitest';
import cases from '../../../fixtures/placement.json';
import type { Anchor } from './project';
import { placeScoreboard } from './scoreboard-placement';

describe('casos compartidos con el renderer', () => {
  it.each(cases)('$name', ({ size, position, scale, video, expected }) => {
    const design = { position: { ...position, anchor: position.anchor as Anchor }, scale };
    expect(placeScoreboard(size, design, video)).toEqual(expected);
  });
});

describe.each(['top', 'middle', 'bottom'] as const)('%s', (vertical) => {
  it.each(['left', 'center', 'right'] as const)('%s: nunca se sale del vídeo', (horizontal) => {
    const video = { width: 320, height: 568 };
    for (const margin of [0, 40, 5000]) {
      const position = {
        anchor: `${vertical}-${horizontal}`,
        marginX: margin,
        marginY: margin,
      } as const;
      const size = { width: 1101, height: 71 };
      const { x, y, width, height } = placeScoreboard(size, { position, scale: 3 }, video);
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(video.width);
      expect(y + height).toBeLessThanOrEqual(video.height);
    }
  });
});
