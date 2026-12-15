import { describe, expect, it } from 'vitest';
import { materializeCover, templateElements } from './cover';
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
import type {
  CoverDesign,
  CoverElement,
  MatchInfo,
  Player,
  ScoreboardDesign,
  Team,
  TeamId,
  TeamLogo,
} from './project';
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

describe('portada por elementos', () => {
  const source = sourceOf();
  const picture: TeamLogo = { png: new Uint8Array([9, 9, 9]), width: 30, height: 10 };
  const designOf = (change: Partial<CoverDesign> = {}): CoverDesign => ({ ...materializeCover(source), ...change });
  const draw = (cover: CoverDesign, options: Options = {}) =>
    drawCover({ ...sourceOf(options), cover }, measure);
  const edited = (kind: CoverElement['kind'], change: Partial<CoverElement>) =>
    designOf({
      elements: materializeCover(source).elements.map((element) =>
        element.kind === kind ? { ...element, ...change } : element,
      ),
    });
  const element = (change: Partial<CoverElement>): CoverElement => ({
    id: 'nuevo',
    kind: 'text',
    visible: true,
    box: { x: 10, y: 10, width: 50, height: 10 },
    style: {},
    ...change,
  });
  const tags = (svg: string, name: string) =>
    [...svg.matchAll(new RegExp(`<${name} ([^>]*)>`, 'g'))].map(([, attributes = '']) => attributes);

  it('ocultar el lugar lo quita aunque esté relleno, sin mover lo demás', () => {
    const before = texts(draw(designOf()));
    const after = texts(draw(edited('venue', { visible: false })));
    expect(after.map(({ text }) => text)).not.toContain('Polideportivo «Anoeta»');
    expect(after).toEqual(before.filter(({ text }) => text !== 'Polideportivo «Anoeta»'));
  });

  it('un dato vacío no se ve, y lo demás sigue donde estaba', () => {
    const before = texts(draw(designOf()));
    const after = texts(draw(designOf(), { match: { date: '', time: '' } }));
    expect(after).toEqual(before.filter(({ text }) => text !== '7 de diciembre de 2026 · 18:30'));
  });

  it('un equipo sin escudo: no se ve el escudo y su nombre queda donde estaba', () => {
    const before = draw(designOf());
    const after = draw(designOf(), { B: { logo: null } });
    expect(count(after, 'image')).toBe(1);
    expect(textOf(after, 'Los <Tigres>')).toEqual(textOf(before, 'Los <Tigres>'));
  });

  it('se dibujan en orden de capas: el último, delante', () => {
    const cartel = element({ id: 'cartel', kind: 'image', image: 'cartel' });
    const text = element({ id: 'texto', text: 'Jornada 12' });
    const svg = (elements: CoverElement[]) => draw(designOf({ elements, images: { cartel: picture } }));
    const front = svg([cartel, text]);
    expect(front.indexOf('<image')).toBeLessThan(front.indexOf('Jornada 12'));
    const back = svg([text, cartel]);
    expect(back.indexOf('Jornada 12')).toBeLessThan(back.indexOf('<image'));
  });

  it('un texto añadido, con la tipografía del diseño y su color', () => {
    const cover = designOf({
      elements: [element({ text: 'Jornada 12', style: { color: '#ff0000' } })],
    });
    const svg = draw(cover, { design: { fontFamily: 'Rajdhani' } });
    const box = textOf(svg, 'Jornada 12')!;
    expect(box.fill).toBe('#ff0000');
    expect(svg).toContain('font-family="Rajdhani"');
    // Alto de la caja: el 10 % de 1080, una línea.
    expect(box.size).toBeCloseTo(108 / 1.3);
  });

  it('un texto que no cabe en su ancho se reduce, sin salirse', () => {
    const long = 'Campeonato de Euskadi de clubes de voleibol femenino '.repeat(3).trim();
    const svg = draw(designOf({ elements: [element({ text: long })] }));
    const box = textOf(svg, long)!;
    expect(box.size).toBeLessThan(108 / 1.3);
    expect(box.left).toBeCloseTo(192);
    expect(box.right).toBeCloseTo(192 + 960);
  });

  it.each([
    ['start', 192],
    ['middle', 192 + 480],
    ['end', 192 + 960],
  ] as const)('alineación %s', (align, x) => {
    const svg = draw(designOf({ elements: [element({ text: 'A', style: { align } })] }));
    const [attributes = ''] = tags(svg, 'text');
    expect(attribute(attributes, 'text-anchor')).toBe(align);
    expect(Number(attribute(attributes, 'x'))).toBeCloseTo(x);
  });

  it('opacidad, tipografía y color propios', () => {
    const style = { opacity: 0.5, fontFamily: 'Oswald', color: '#00ff00' } as const;
    const svg = draw(edited('name', { style }));
    const [attributes = ''] = tags(svg, 'text').filter((text) => text.includes('font-size="104"') || text.includes('#00ff00'));
    expect(attribute(attributes, 'opacity')).toBe('0.5');
    expect(attribute(attributes, 'font-family')).toBe('Oswald');
    expect(attribute(attributes, 'fill')).toBe('#00ff00');
  });

  it('una imagen añadida ocupa su caja, sin deformarse', () => {
    const cover = designOf({
      elements: [element({ kind: 'image', image: 'cartel', box: { x: 50, y: 50, width: 25, height: 10 } })],
      images: { cartel: picture },
    });
    const [attributes = ''] = tags(draw(cover), 'image');
    expect(attributes).toMatch(/^x="960" y="540" width="480" height="108" href="data:image\/png;base64,/);
    // Sin `preserveAspectRatio`: se encaja entera y centrada.
    expect(attributes).not.toContain('preserveAspectRatio');
  });

  it('la raya del nombre sigue al texto con cualquier alineación', () => {
    const elements = templateElements('lower-third', source);
    const svg = draw(designOf({ elements }), { design: { useTeamColors: true } });
    const name = textOf(svg, 'CV Ñuñoa')!;
    const bar = tags(svg, 'rect').find((rect) => attribute(rect, 'fill') === source.teams.A.colors.primary)!;
    expect(Number(attribute(bar, 'x'))).toBeCloseTo(name.left);
    expect(Number(attribute(bar, 'width'))).toBeCloseTo(name.right - name.left);
  });

  it('la franja de la plantilla inferior va detrás, con el color principal del diseño', () => {
    const svg = draw(designOf({ elements: templateElements('lower-third', source) }));
    const band = tags(svg, 'rect')[1]!;
    expect(attribute(band, 'fill')).toBe(source.design.colors.primary);
    expect(attribute(band, 'opacity')).toBe('0.9');
  });

  it('una caja fuera de la portada se dibuja pegada al borde', () => {
    const box = { x: 90, y: -5, width: 20, height: 10 };
    const cover = designOf({ elements: [element({ kind: 'image', image: 'a', box })], images: { a: picture } });
    const [attributes = ''] = tags(draw(cover), 'image');
    expect(attributes).toMatch(/^x="1536" y="0" width="384" height="108"/);
  });

  it.each(['versus', 'lower-third'] as const)('la plantilla %s tiene todo dentro y sin solaparse', (template) => {
    expectTidy(draw(designOf({ elements: templateElements(template, source) })));
  });

  describe('fondo', () => {
    const backgroundOf = (svg: string) => svg.slice(svg.indexOf('>') + 1, svg.indexOf('<text'));

    it('por defecto, el color de fondo del diseño', () => {
      const design = { colors: { ...createDesign('x').colors, background: '#123456' } };
      expect(backgroundOf(draw(designOf(), { design }))).toBe(
        '<rect x="0" y="0" width="1920" height="1080" fill="#123456"/>',
      );
    });

    it('un color elegido', () => {
      const svg = draw(designOf({ background: { kind: 'color', color: '#abcdef' } }));
      expect(backgroundOf(svg)).toBe('<rect x="0" y="0" width="1920" height="1080" fill="#abcdef"/>');
    });

    it('un degradado de dos colores con su dirección', () => {
      const svg = draw(designOf({ background: { kind: 'gradient', from: '#000000', to: '#ffffff', angle: 90 } }));
      expect(backgroundOf(svg)).toBe(
        '<defs><linearGradient id="cover-background" x1="0.5" y1="0" x2="0.5" y2="1">' +
          '<stop offset="0" stop-color="#000000"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs>' +
          '<rect x="0" y="0" width="1920" height="1080" fill="url(#cover-background)"/>',
      );
    });

    it.each([
      ['recortada', 'cover', ' preserveAspectRatio="xMidYMid slice"'],
      ['ajustada', 'contain', ''],
    ] as const)('una imagen %s, con el color de fondo del diseño detrás', (_, fit, extra) => {
      const svg = draw(designOf({ background: { kind: 'image', image: 'foto', fit }, images: { foto: picture } }));
      const background = backgroundOf(svg);
      expect(background).toMatch(/^<rect x="0" y="0" width="1920" height="1080" fill="#[\da-f]{6}"\/>/);
      expect(background).toMatch(
        new RegExp(`<image x="0" y="0" width="1920" height="1080" href="data:image/png;base64,[^"]+"${extra}/>$`),
      );
    });

    it('transparente: no pinta nada detrás', () => {
      const svg = draw(designOf({ background: { kind: 'transparent' } }));
      expect(backgroundOf(svg)).toBe('');
    });

    it('el velo va encima del fondo y debajo de los elementos', () => {
      const cover = designOf({
        background: { kind: 'image', image: 'foto', fit: 'cover' },
        veil: { color: '#000000', opacity: 0.6 },
        images: { foto: picture },
      });
      expect(backgroundOf(draw(cover))).toMatch(
        /<image [^>]*\/><rect x="0" y="0" width="1920" height="1080" fill="#000000" opacity="0.6"\/>$/,
      );
      const transparent = draw({ ...cover, background: { kind: 'transparent' }, veil: { color: '#ffffff', opacity: 0.3 } });
      expect(backgroundOf(transparent)).toBe(
        '<rect x="0" y="0" width="1920" height="1080" fill="#ffffff" opacity="0.3"/>',
      );
    });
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
