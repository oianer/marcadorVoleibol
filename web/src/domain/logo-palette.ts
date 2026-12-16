// Paleta de un escudo (C1 y C2 de `colores-desde-el-escudo`): los colores que más se ven, en OKLab,
// sin el fondo transparente ni el fondo opaco que llega a los bordes. Pura y determinista.
import { chroma, deltaE, oklabToHex, rgbToOklab, type Oklab } from './oklab';

/** Píxeles RGBA, fila a fila, como los de un `ImageData`. */
export interface Pixels {
  readonly width: number;
  readonly height: number;
  readonly data: ArrayLike<number>;
}

/** Lado largo al que se reduce la imagen antes de contar. */
export const PALETTE_SAMPLE_SIDE = 64;
/** Colores que se devuelven como mucho. */
export const PALETTE_SIZE = 6;

const MIN_ALPHA = 128;
const BACKGROUND_SAME = 0.05;
const BACKGROUND_SHARE = 0.6;
const CLUSTERS = 8;
const ITERATIONS = 10;
const MERGE_BELOW = 0.06;
/** Grupos más pequeños (bordes suavizados, ruido de JPEG) no se ofrecen. */
const MIN_SHARE = 0.01;
const SEED = 0x5eed;

/** Hasta seis `#rrggbb`, de más a menos representativo. Vacía si no hay píxeles opacos. */
export function logoPalette(pixels: Pixels): string[] {
  const { points, ring } = sample(pixels);
  if (points.length === 0) return [];

  const counted = withoutBackground(points, ring);
  const clusters = merge(kMeans(counted));
  const total = counted.length;
  return clusters
    .map((cluster) => ({ ...cluster, share: cluster.size / total }))
    .filter(({ share }) => share >= MIN_SHARE)
    .map((cluster, index) => ({ ...cluster, index, weight: cluster.share * (0.5 + chroma(cluster.color)) }))
    .sort((first, second) => second.weight - first.weight || first.index - second.index)
    .slice(0, PALETTE_SIZE)
    .map(({ color }) => oklabToHex(color));
}

interface Sample {
  /** Píxeles opacos de la imagen reducida. */
  readonly points: Oklab[];
  /** El anillo del borde: `null` donde es transparente. */
  readonly ring: (Oklab | null)[];
}

/** Reduce a `PALETTE_SAMPLE_SIDE` de lado largo (vecino más próximo) y descarta lo transparente. */
function sample({ width, height, data }: Pixels): Sample {
  const scale = Math.min(1, PALETTE_SAMPLE_SIDE / Math.max(width, height, 1));
  const columns = Math.max(1, Math.round(width * scale));
  const rows = Math.max(1, Math.round(height * scale));
  const points: Oklab[] = [];
  const ring: (Oklab | null)[] = [];
  for (let y = 0; y < rows; y++) {
    const sourceY = Math.min(height - 1, Math.floor(((y + 0.5) * height) / rows));
    for (let x = 0; x < columns; x++) {
      const sourceX = Math.min(width - 1, Math.floor(((x + 0.5) * width) / columns));
      const offset = (sourceY * width + sourceX) * 4;
      const opaque = data[offset + 3]! >= MIN_ALPHA;
      const color = opaque ? rgbToOklab(data[offset]!, data[offset + 1]!, data[offset + 2]!) : null;
      if (color) points.push(color);
      if (x === 0 || y === 0 || x === columns - 1 || y === rows - 1) ring.push(color);
    }
  }
  return { points, ring };
}

/**
 * C1: si más del 60 % del borde es de un mismo color opaco, es un fondo y no se cuenta,
 * salvo que no quede casi nada más (un escudo de un solo color).
 */
function withoutBackground(points: Oklab[], ring: (Oklab | null)[]): Oklab[] {
  const opaque = ring.filter((color): color is Oklab => color !== null);
  let best: Oklab[] = [];
  for (const candidate of opaque) {
    const near = opaque.filter((color) => deltaE(color, candidate) < BACKGROUND_SAME);
    if (near.length > best.length) best = near;
  }
  if (best.length <= ring.length * BACKGROUND_SHARE) return points;

  const background = mean(best);
  const rest = points.filter((color) => deltaE(color, background) >= BACKGROUND_SAME);
  return rest.length >= points.length * MIN_SHARE ? rest : points;
}

interface Cluster {
  readonly color: Oklab;
  readonly size: number;
}

/** C2: *k-means* con inicialización *k-means++* y semilla fija. */
function kMeans(points: Oklab[]): Cluster[] {
  const random = mulberry32(SEED);
  const centers: Oklab[] = [points[Math.floor(random() * points.length)]!];
  const nearest = points.map((point) => squared(point, centers[0]!));
  while (centers.length < CLUSTERS) {
    const total = nearest.reduce((sum, distance) => sum + distance, 0);
    // Ya no quedan colores distintos de los elegidos.
    if (total === 0) break;
    let target = random() * total;
    let chosen = points.length - 1;
    for (let index = 0; index < points.length; index++) {
      target -= nearest[index]!;
      if (target <= 0 && nearest[index]! > 0) {
        chosen = index;
        break;
      }
    }
    const center = points[chosen]!;
    centers.push(center);
    points.forEach((point, index) => {
      nearest[index] = Math.min(nearest[index]!, squared(point, center));
    });
  }

  let assignment = new Array<number>(points.length).fill(0);
  for (let iteration = 0; iteration < ITERATIONS; iteration++) {
    assignment = points.map((point) => closest(point, centers));
    const groups = centers.map(() => [] as Oklab[]);
    points.forEach((point, index) => groups[assignment[index]!]!.push(point));
    groups.forEach((group, index) => {
      if (group.length > 0) centers[index] = mean(group);
    });
  }
  const sizes = centers.map(() => 0);
  for (const index of assignment) sizes[index]!++;
  return centers
    .map((color, index) => ({ color, size: sizes[index]! }))
    .filter(({ size }) => size > 0);
}

/** C2: junta los grupos que el ojo apenas distingue, empezando por los más cercanos. */
function merge(clusters: Cluster[]): Cluster[] {
  const result = [...clusters];
  for (;;) {
    let pair: [number, number] | null = null;
    let shortest = MERGE_BELOW;
    for (let first = 0; first < result.length; first++) {
      for (let second = first + 1; second < result.length; second++) {
        const distance = deltaE(result[first]!.color, result[second]!.color);
        if (distance < shortest) {
          shortest = distance;
          pair = [first, second];
        }
      }
    }
    if (!pair) return result;
    const [first, second] = [result[pair[0]]!, result[pair[1]]!];
    const size = first.size + second.size;
    const blend = (key: keyof Oklab) => (first.color[key] * first.size + second.color[key] * second.size) / size;
    result[pair[0]] = { color: { l: blend('l'), a: blend('a'), b: blend('b') }, size };
    result.splice(pair[1], 1);
  }
}

function closest(point: Oklab, centers: readonly Oklab[]): number {
  let best = 0;
  let shortest = Infinity;
  centers.forEach((center, index) => {
    const distance = squared(point, center);
    if (distance < shortest) {
      shortest = distance;
      best = index;
    }
  });
  return best;
}

function squared(first: Oklab, second: Oklab): number {
  return (first.l - second.l) ** 2 + (first.a - second.a) ** 2 + (first.b - second.b) ** 2;
}

function mean(colors: readonly Oklab[]): Oklab {
  const sum = (key: keyof Oklab) => colors.reduce((total, color) => total + color[key], 0) / colors.length;
  return { l: sum('l'), a: sum('a'), b: sum('b') };
}

/** Generador pseudoaleatorio pequeño con semilla: el mismo escudo da siempre la misma paleta. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
