import { describe, expect, it } from 'vitest';
import cases from '../../../fixtures/placement.json';
import type { Anchor } from './project';
import { nudgePosition, placeScoreboard, positionOf } from './scoreboard-placement';

describe('casos compartidos con el renderer', () => {
  it.each(cases)('$name', ({ size, position, scale, video, expected }) => {
    const design = { position: { ...position, anchor: position.anchor as Anchor }, scale };
    expect(placeScoreboard(size, design, video)).toEqual(expected);
  });
});

describe.each(['top', 'middle', 'bottom'] as const)('%s', (vertical) => {
  it.each(['left', 'center', 'right'] as const)('%s: nunca se sale del vídeo', (horizontal) => {
    const video = { width: 320, height: 568 };
    for (const offset of [0, 40, 100]) {
      const position = {
        anchor: `${vertical}-${horizontal}`,
        offsetX: offset,
        offsetY: offset,
      } as const;
      const size = { width: 1101, height: 71 };
      const { x, y, width, height } = placeScoreboard(size, { position, scale: 3 }, video);
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(video.width);
      expect(y + height).toBeLessThanOrEqual(video.height);
    }
  });
});

const FULL_HD = { width: 1920, height: 1080 };
/** Un marcador de 400 × 100 con su esquina en (x, y). */
const board = (x: number, y: number) => ({ x, y, width: 400, height: 100 });

describe('de rectángulo a posición', () => {
  it.each([
    ['arriba a la izquierda', board(96, 54), 'top-left', 5, 5],
    ['abajo a la derecha', board(1462, 926), 'bottom-right', 3, 5],
    ['centrado', board(760, 490), 'middle-center', 0, 0],
    ['cerca del centro horizontal', board(790, 54), 'top-center', 0, 5],
    ['justo fuera del imán', board(799, 54), 'top-right', 37.6, 5],
    ['fuera del vídeo', board(-50, 5000), 'bottom-left', 0, 0],
  ])('%s', (_name, rect, anchor, offsetX, offsetY) => {
    expect(positionOf(rect, FULL_HD)).toEqual({ anchor, offsetX, offsetY });
  });

  it.each(['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const)(
    '%s: colocar lo que devuelve deja el marcador donde estaba',
    (anchor) => {
      for (const video of [FULL_HD, { width: 1280, height: 720 }]) {
        const position = { anchor, offsetX: 7.3, offsetY: 12.5 };
        const placed = placeScoreboard({ width: 400, height: 100 }, { position, scale: 1 }, video);
        expect(positionOf(placed, video)).toEqual(position);
      }
    },
  );
});

describe('flechas', () => {
  const nudge = (
    position: Parameters<typeof nudgePosition>[0],
    by: { x: number; y: number },
    video = FULL_HD,
  ) => {
    const placed = placeScoreboard({ width: 400, height: 100 }, { position, scale: 1 }, video);
    return nudgePosition(position, placed, video, by);
  };

  it.each([
    ['desde la izquierda', 'top-left', 3, { x: 0.5, y: 0 }, 'top-left', 3.5],
    ['desde la derecha', 'top-right', 3, { x: 0.5, y: 0 }, 'top-right', 2.5],
    ['con Mayús', 'top-left', 3, { x: 5, y: 0 }, 'top-left', 8],
    ['saliendo del centro', 'top-center', 0, { x: 0.5, y: 0 }, 'top-right', 39.1],
    ['contra el borde', 'top-left', 0, { x: -0.5, y: 0 }, 'top-left', 0],
    ['atascado en el borde contrario', 'top-left', 100, { x: -0.5, y: 0 }, 'top-right', 0.5],
  ] as const)('%s', (_name, anchor, offsetX, by, expected, moved) => {
    const position = { anchor, offsetX, offsetY: 5 };
    expect(nudge(position, by)).toEqual({ anchor: expected, offsetX: moved, offsetY: 5 });
  });

  it('en vertical no toca el eje horizontal', () => {
    const position = { anchor: 'top-center', offsetX: 20, offsetY: 5 } as const;
    expect(nudge(position, { x: 0, y: 0.5 })).toEqual({ ...position, offsetY: 5.5 });
  });

  it('pulsaciones seguidas avanzan de medio en medio, también a 720p', () => {
    let position: Parameters<typeof nudgePosition>[0] = {
      anchor: 'bottom-left',
      offsetX: 0,
      offsetY: 3,
    };
    for (let step = 1; step <= 20; step++) {
      position = nudge(position, { x: 0.5, y: 0 }, { width: 1280, height: 720 });
      expect(position).toEqual({ anchor: 'bottom-left', offsetX: step / 2, offsetY: 3 });
    }
  });
});
