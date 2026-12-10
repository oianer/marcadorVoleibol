import { describe, expect, it } from 'vitest';
import { createDesign } from './create-project';
import { presentationSample } from './presentation.testing';
import { INTRO_SIZE } from './package-format';
import {
  drawCover,
  drawLineup,
  drawPresentationScreen,
  formatDate,
  INTRO_LOGO_SIZE,
  type PresentationSource,
} from './presentation-svg';
import type { MatchInfo, Player, ScoreboardDesign, Team, TeamId } from './project';
import { CAP_HEIGHT } from './scoreboard-svg';

const measure = (text: string) => text.length * 0.5;
const { width: WIDTH, height: HEIGHT } = INTRO_SIZE;

interface Options {
  match?: Partial<MatchInfo>;
  design?: Partial<ScoreboardDesign>;
  A?: Partial<Team>;
  B?: Partial<Team>;
}

function sourceOf(options: Options = {}): PresentationSource {
  const project = presentationSample();
  return {
    match: { ...project.match, ...options.match },
    teams: { A: { ...project.teams.A, ...options.A }, B: { ...project.teams.B, ...options.B } },
    design: { ...createDesign('x'), ...options.design },
  };
}

const attribute = (attributes: string, key: string) =>
  new RegExp(`(?:^| )${key}="([^"]*)"`).exec(attributes)?.[1] ?? '';

interface TextBox {
  readonly text: string;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly size: number;
  readonly fill: string;
}

/** Cada texto y lo que ocupa, con el mismo medidor con el que se ha dibujado. */
function texts(svg: string): TextBox[] {
  return [...svg.matchAll(/<text ([^>]*)>([^<]*)</g)].map(([, attributes = '', raw = '']) => {
    const text = raw.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
    const number = (key: string) => Number(attribute(attributes, key));
    const size = number('font-size');
    const width = measure(text) * size;
    const x = number('x');
    const anchor = attribute(attributes, 'text-anchor');
    const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
    const font = attribute(attributes, 'font-family') as keyof typeof CAP_HEIGHT;
    const y = number('y');
    return {
      text,
      left,
      right: left + width,
      top: y - size * CAP_HEIGHT[font],
      bottom: y + size * 0.2,
      size,
      fill: attribute(attributes, 'fill'),
    };
  });
}

const textOf = (svg: string, text: string) => texts(svg).find((box) => box.text === text);
const count = (svg: string, name: string) => svg.split(`<${name} `).length - 1;

/** Todo dentro de la pantalla y sin textos que se solapen. */
function expectTidy(svg: string): void {
  const boxes = texts(svg);
  for (const box of boxes) {
    expect(box.left, box.text).toBeGreaterThanOrEqual(-1e-6);
    expect(box.right, box.text).toBeLessThanOrEqual(WIDTH + 1e-6);
    expect(box.top, box.text).toBeGreaterThanOrEqual(0);
    expect(box.bottom, box.text).toBeLessThanOrEqual(HEIGHT);
    expect(box.text.trim(), 'sin textos vacíos').not.toBe('');
  }
  boxes.forEach((a, index) => {
    for (const b of boxes.slice(index + 1)) {
      const apart = a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
      expect(apart, `«${a.text}» y «${b.text}»`).toBe(true);
    }
  });
}

/** Lo que ocupa el contenido, sin el fondo. */
function verticalExtent(svg: string): { top: number; bottom: number } {
  const tops = texts(svg).map((box) => box.top);
  const bottoms = texts(svg).map((box) => box.bottom);
  for (const [, attributes = ''] of svg.matchAll(/<image ([^>]*)>/g)) {
    const y = Number(attribute(attributes, 'y'));
    tops.push(y);
    bottoms.push(y + Number(attribute(attributes, 'height')));
  }
  return { top: Math.min(...tops), bottom: Math.max(...bottoms) };
}

describe('portada', () => {
  it('muestra todos los datos rellenos', () => {
    const svg = drawCover(sourceOf(), measure);
    expect(texts(svg).map(({ text }) => text)).toEqual([
      'Liga «Ñandú» & Cía. · Sénior',
      'Con presentación',
      'CV Ñuñoa',
      'vs',
      'Los <Tigres>',
      '7 de diciembre de 2026 · 18:30',
      'Polideportivo «Anoeta»',
      'Jornada 12 · Retransmisión en directo',
    ]);
    expect(count(svg, 'image')).toBe(2);
    expectTidy(svg);
  });

  it('mide lo que el motor espera y tiene fondo', () => {
    const design = { colors: { ...createDesign('x').colors, background: '#123456' } };
    const svg = drawCover(sourceOf({ design }), measure);
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="1920" height="1080"/);
    expect(svg).toContain('<rect x="0" y="0" width="1920" height="1080" fill="#123456"/>');
  });

  it.each<[string, Partial<MatchInfo>, string[]]>([
    ['sin lugar', { venue: '' }, ['Polideportivo «Anoeta»']],
    ['sin hora', { time: '' }, ['7 de diciembre de 2026 · 18:30']],
    ['sin competición ni categoría', { competition: ' ', category: '' }, ['Liga «Ñandú» & Cía. · Sénior']],
    [
      'solo con el nombre',
      { competition: '', category: '', date: '', time: '', venue: '', note: '' },
      ['7 de diciembre de 2026 · 18:30', 'Polideportivo «Anoeta»'],
    ],
  ])('datos incompletos (%s): ni el dato ni un hueco', (_, match, missing) => {
    const svg = drawCover(sourceOf({ match }), measure);
    const shown = texts(svg).map(({ text }) => text);
    for (const text of missing) expect(shown).not.toContain(text);
    // Lo que queda sigue centrado: no hay sitio reservado para lo que falta.
    const { top, bottom } = verticalExtent(svg);
    // Cada línea deja algo de aire, así que no es exacto; un hueco movería más de 40 el centro.
    expect(Math.abs((top + bottom) / 2 - HEIGHT / 2)).toBeLessThan(20);
    expectTidy(svg);
  });

  it('solo la hora o solo la fecha', () => {
    expect(textOf(drawCover(sourceOf({ match: { date: '' } }), measure), '18:30')).toBeDefined();
    const withoutTime = drawCover(sourceOf({ match: { time: '' } }), measure);
    expect(textOf(withoutTime, '7 de diciembre de 2026')).toBeDefined();
  });

  it('equipo sin escudo: solo su nombre', () => {
    const svg = drawCover(sourceOf({ B: { logo: null } }), measure);
    expect(count(svg, 'image')).toBe(1);
    expect(textOf(svg, 'Los <Tigres>')).toBeDefined();
    expectTidy(svg);
  });

  it('sin ningún escudo, sin el hueco de los escudos', () => {
    const svg = drawCover(sourceOf({ A: { logo: null }, B: { logo: null } }), measure);
    expect(count(svg, 'image')).toBe(0);
    const { top, bottom } = verticalExtent(svg);
    expect(bottom - top).toBeLessThan(HEIGHT - INTRO_LOGO_SIZE * 1.5);
    expectTidy(svg);
  });

  it('textos largos: se reducen hasta caber', () => {
    const long = 'Campeonato de Euskadi de clubes de voleibol femenino '.repeat(3);
    const svg = drawCover(
      sourceOf({
        match: { name: long, competition: long, venue: long, note: long },
        A: { name: long },
        B: { name: long },
      }),
      measure,
    );
    expect(textOf(svg, long.trim())!.size).toBeLessThan(104);
    expectTidy(svg);
  });

  it('usa los colores y la tipografía del diseño', () => {
    const colors = { primary: '#111111', secondary: '#222222', background: '#333333', text: '#444444' };
    const svg = drawCover(sourceOf({ design: { fontFamily: 'Oswald', colors } }), measure);
    expect(svg).not.toContain('font-family="Barlow Condensed"');
    expect(svg).toContain('font-family="Oswald"');
    expect(textOf(svg, 'Con presentación')!.fill).toBe('#444444');
    expect(textOf(svg, 'vs')!.fill).toBe('#222222');
  });

  it('con los colores de los equipos, los subraya con ellos', () => {
    const withColors = drawCover(sourceOf({ design: { useTeamColors: true } }), measure);
    const { A, B } = presentationSample().teams;
    expect(withColors).toContain(`fill="${A.colors.primary}"`);
    expect(withColors).toContain(`fill="${B.colors.primary}"`);
    const without = drawCover(sourceOf({ design: { useTeamColors: false } }), measure);
    expect(without).not.toContain(`fill="${A.colors.primary}"`);
  });
});

describe('alineación', () => {
  const players = (count: number, extra: Partial<Player> = {}): Player[] =>
    Array.from({ length: count }, (_, index) => ({
      number: index + 1,
      name: `Jugadora ${index + 1}`,
      libero: false,
      captain: false,
      ...extra,
    }));

  /** Los dorsales de cada columna, de izquierda a derecha. */
  function columns(svg: string): string[][] {
    const numbers = texts(svg).filter(({ text }) => /^\d+$/.test(text));
    const lefts = [...new Set(numbers.map(({ right }) => Math.round(right)))].sort((a, b) => a - b);
    return lefts.map((right) =>
      numbers
        .filter((box) => Math.round(box.right) === right)
        .sort((a, b) => a.top - b.top)
        .map(({ text }) => text),
    );
  }

  it('una columna por equipo, en el orden de la lista', () => {
    const svg = drawLineup(sourceOf(), measure);
    const { A, B } = presentationSample().teams;
    expect(columns(svg)).toEqual([
      A.players.map(({ number }) => String(number)),
      B.players.map(({ number }) => String(number)),
    ]);
    expect(textOf(svg, 'CV Ñuñoa')).toBeDefined();
    expect(textOf(svg, 'Lucía <Pérez> & Co.')).toBeDefined();
    expectTidy(svg);
  });

  it('14 jugadoras por equipo caben', () => {
    const svg = drawLineup(sourceOf({ A: { players: players(14) }, B: { players: players(14) } }), measure);
    expect(columns(svg).map((column) => column.length)).toEqual([14, 14]);
    expectTidy(svg);
    // Legible a 720p: al menos 18 píxeles.
    const smallest = Math.min(...texts(svg).map(({ size }) => size));
    expect(smallest * (720 / HEIGHT)).toBeGreaterThanOrEqual(18);
  });

  it.each<TeamId>(['A', 'B'])('un solo equipo (%s): su columna, centrada', (team) => {
    const other = team === 'A' ? 'B' : 'A';
    const svg = drawLineup(sourceOf({ [team]: { players: players(5) }, [other]: { players: [] } }), measure);
    expect(columns(svg)).toEqual([['1', '2', '3', '4', '5']]);
    const name = presentationSample().teams[other].name;
    expect(textOf(svg, name)).toBeUndefined();
    const bars = [...svg.matchAll(/<rect ([^>]*)>/g)]
      .map(([, attributes = '']) => ({
        x: Number(attribute(attributes, 'x')),
        width: Number(attribute(attributes, 'width')),
      }))
      .filter(({ width }) => width < WIDTH && width > 500);
    expect(bars.length).toBeGreaterThan(0);
    for (const { x, width } of bars) expect(x + width / 2).toBeCloseTo(WIDTH / 2);
    expectTidy(svg);
  });

  it('las líberos llevan «L»', () => {
    const svg = drawLineup(sourceOf(), measure);
    expect(texts(svg).filter(({ text }) => text === 'L')).toHaveLength(3);
    const none = drawLineup(sourceOf({ A: { players: players(3) }, B: { players: [] } }), measure);
    expect(textOf(none, 'L')).toBeUndefined();
  });

  it('la capitanía lleva «C», también junto a la «L»', () => {
    const [first, second] = players(2);
    const svg = drawLineup(
      sourceOf({
        A: { players: [{ ...first!, captain: true, libero: true }, second!] },
        B: { players: [] },
      }),
      measure,
    );
    expect(texts(svg).filter(({ text }) => text === 'C')).toHaveLength(1);
    expect(texts(svg).filter(({ text }) => text === 'L')).toHaveLength(1);
    expectTidy(svg);
  });

  it('nombres largos y equipos sin escudo', () => {
    const long = 'Maite Zubizarreta Goikoetxea Etxeberria Arrieta '.repeat(2);
    const svg = drawLineup(
      sourceOf({
        A: { name: long, logo: null, players: players(14, { name: long, libero: true, captain: true }) },
        B: { players: players(14, { name: long }) },
      }),
      measure,
    );
    expect(count(svg, 'image')).toBe(1);
    expectTidy(svg);
  });

  it('sin nombre, solo el dorsal', () => {
    const svg = drawLineup(
      sourceOf({ A: { players: [{ number: 4, name: '', libero: false, captain: false }] }, B: { players: [] } }),
      measure,
    );
    expect(texts(svg).map(({ text }) => text)).toEqual(['CV Ñuñoa', '4']);
  });

  it('sin jugadoras, solo el fondo', () => {
    const svg = drawLineup(sourceOf({ A: { players: [] }, B: { players: [] } }), measure);
    expect(count(svg, 'text')).toBe(0);
  });
});

it('elige el dibujo de cada pantalla', () => {
  const source = sourceOf();
  expect(drawPresentationScreen('cover', source, measure)).toBe(drawCover(source, measure));
  expect(drawPresentationScreen('lineup', source, measure)).toBe(drawLineup(source, measure));
});

it.each([
  ['2026-12-07', '7 de diciembre de 2026'],
  ['2027-01-31', '31 de enero de 2027'],
  ['', ''],
  ['2026-13-01', '2026-13-01'],
])('fecha %j: %j', (date, expected) => {
  expect(formatDate(date)).toBe(expected);
});
