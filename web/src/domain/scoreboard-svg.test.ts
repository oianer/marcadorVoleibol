import { describe, expect, it } from 'vitest';
import { createDesign, createProject } from './create-project';
import { logOf, points, s, setStart, timeout } from './match-log.testing';
import { currentState } from './match-state';
import type { ScoreboardDesign, Team, TeamLogo } from './project';
import { drawScoreboard, scoreboardState, type ScoreboardState } from './scoreboard-svg';

const measure = (text: string) => text.length * 0.5;
const logo: TeamLogo = { png: new Uint8Array([1, 2, 3]), width: 10, height: 20 };
const base = createProject({ name: 'Prueba' }).teams;
const teams = {
  A: { ...base.A, name: 'Alfa', abbreviation: 'ALF', logo },
  B: { ...base.B, name: 'Beta', abbreviation: 'BET', logo },
};
const state: ScoreboardState = {
  score: s(21, 19),
  setsWon: s(2, 1),
  serving: 'A',
  timeouts: s(0, 0),
  maxTimeouts: 2,
  timeoutNotice: null,
};

interface Options {
  design?: Partial<ScoreboardDesign>;
  visible?: Partial<ScoreboardDesign['visible']>;
  A?: Partial<Team>;
  B?: Partial<Team>;
  state?: Partial<ScoreboardState>;
}

function draw(options: Options = {}) {
  const design = { ...createDesign('x'), ...options.design };
  return drawScoreboard(
    { ...design, visible: { ...design.visible, ...options.visible } },
    { A: { ...teams.A, ...options.A }, B: { ...teams.B, ...options.B } },
    { ...state, ...options.state },
    measure,
  );
}

const texts = (svg: string) => [...svg.matchAll(/<text[^>]*>([^<]*)</g)].map((match) => match[1]);
const count = (svg: string, name: string) => svg.split(`<${name} `).length - 1;

/** Lo que ocupa cada texto, imagen y marca de saque. */
function contentBoxes(svg: string) {
  return [...svg.matchAll(/<(text|image|rect)([^>]*?)\/?>([^<]*)/g)].flatMap((match) => {
    const [name = '', attributes = '', text = ''] = match.slice(1);
    const get = (key: string) => Number(new RegExp(` ${key}="([^"]*)"`).exec(attributes)?.[1]);
    const x = get('x');
    const y = get('y');
    if (name === 'text') {
      const size = get('font-size');
      const width = measure(text) * size;
      const left = x - (attributes.includes('"middle"') ? width / 2 : 0);
      return [{ left, right: left + width, top: y - size * 0.7, bottom: y }];
    }
    const isServe = get('width') === get('height') && get('rx') === get('width') / 2;
    if (name === 'rect' && !isServe) return [];
    return [{ left: x, right: x + get('width'), top: y, bottom: y + get('height') }];
  });
}

describe.each(['horizontal', 'compact'] as const)('marcador %s', (layout) => {
  const inLayout = (options: Options = {}) =>
    draw({ ...options, design: { layout, ...options.design } });

  it('muestra nombres, escudos, puntos, sets y saque', () => {
    const { svg } = inLayout();
    expect(texts(svg)).toEqual(
      layout === 'horizontal'
        ? ['Alfa', '2', '21', '19', '1', 'Beta']
        : ['Alfa', '2', '21', 'Beta', '1', '19'],
    );
    expect(count(svg, 'image')).toBe(2);
    expect(contentBoxes(svg)).toHaveLength(9);
  });

  it('solo usa elementos que el navegador y resvg dibujan igual', () => {
    const names = new Set([...inLayout().svg.matchAll(/<(\w+)/g)].map((match) => match[1]));
    expect([...names].sort()).toEqual(['g', 'image', 'rect', 'svg', 'text']);
  });

  it.each([
    ['sets', 7, { setsWon: false }],
    ['puntos', 7, { score: false }],
    ['saque', 8, { serve: false }],
    ['nombres', 7, { name: { A: false, B: false } }],
    ['escudos', 7, { logo: { A: false, B: false } }],
  ])('sin %s se estrecha', (_, elements, visible) => {
    const drawing = inLayout({ visible });
    expect(drawing.width).toBeLessThan(inLayout().width);
    expect(contentBoxes(drawing.svg)).toHaveLength(elements);
  });

  it('oculta por separado lo de cada equipo', () => {
    const { svg } = inLayout({
      visible: { name: { A: false, B: true }, logo: { A: true, B: false } },
    });
    expect(texts(svg)).toHaveLength(5);
    expect(count(svg, 'image')).toBe(1);
  });

  it('con todo oculto es una imagen vacía pero válida', () => {
    const none = { A: false, B: false };
    const drawing = inLayout({
      visible: { name: none, logo: none, score: false, setsWon: false, serve: false, timeouts: false, timeoutNotice: false },
    });
    expect(drawing).toMatchObject({ width: 1, height: 1 });
    expect(count(drawing.svg, 'rect')).toBe(0);
  });

  it('sin escudo no deja hueco ni imagen', () => {
    const without = inLayout({ A: { logo: null }, B: { logo: null } });
    expect(without).toEqual(inLayout({ visible: { logo: { A: false, B: false } } }));
    expect(count(without.svg, 'image')).toBe(0);
  });

  it('reduce un nombre largo hasta que cabe, sin cortarlo ni solaparlo', () => {
    const shortName = 'Nombre larguísimo '.repeat(5).trim();
    const { svg, width, height } = inLayout({ A: { shortName } });
    expect(texts(svg)).toContain(shortName);
    expect(width).toBeLessThan(1500);
    const boxes = contentBoxes(svg);
    for (const [index, a] of boxes.entries()) {
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(a.right).toBeLessThanOrEqual(width);
      expect(a.top).toBeGreaterThanOrEqual(0);
      expect(a.bottom).toBeLessThanOrEqual(height);
      for (const b of boxes.slice(index + 1)) {
        expect(
          a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
        ).toBe(true);
      }
    }
  });

  it('mide igual en todos los estados', () => {
    const { width, height } = inLayout();
    for (const score of [s(0, 0), s(111, 109)]) {
      const drawing = inLayout({ state: { score, serving: 'B', setsWon: s(0, 0) } });
      expect(drawing).toMatchObject({ width, height });
    }
  });

  it.each([
    ['full', 'Alfa'],
    ['short', 'Corto'],
    ['abbreviation', 'ALF'],
  ] as const)('muestra el nombre elegido: %s', (nameStyle, expected) => {
    const { svg } = inLayout({ design: { nameStyle }, A: { shortName: 'Corto' } });
    expect(texts(svg)[0]).toBe(expected);
  });

  it.each(['', ' \u0000 '])('si el elegido está vacío (%j), muestra el completo', (empty) => {
    for (const nameStyle of ['short', 'abbreviation'] as const) {
      const { svg } = inLayout({ design: { nameStyle }, A: { shortName: empty, abbreviation: empty } });
      expect(texts(svg)[0]).toBe('Alfa');
    }
  });

  it('con la abreviatura es más estrecho', () => {
    const { width } = inLayout({ design: { nameStyle: 'abbreviation' } });
    expect(width).toBeLessThan(inLayout({ design: { nameStyle: 'full' } }).width);
  });

  it('usa los colores de equipo o los generales', () => {
    const own = { primary: '#111111', secondary: '#222222', text: '#333333' };
    const colors = {
      primary: '#444444',
      secondary: '#555555',
      background: '#666666',
      text: '#777777',
    };
    const colorsIn = (useTeamColors: boolean) => {
      const { svg } = inLayout({
        A: { colors: own },
        B: { colors: own },
        design: { useTeamColors, colors },
      });
      return [...new Set([...svg.matchAll(/fill="(#\w+)"/g)].map((match) => match[1]))].sort();
    };
    expect(colorsIn(true)).toEqual(['#111111', '#222222', '#333333', '#666666', '#777777']);
    expect(colorsIn(false)).toEqual(['#444444', '#555555', '#666666', '#777777']);
  });

  it('aplica tipografía, opacidad, borde, radio y separación', () => {
    const { svg, width } = inLayout({
      design: {
        fontFamily: 'Oswald',
        opacity: 0.5,
        border: { width: 3, color: '#abcdef' },
        radius: 17,
        gap: 20,
      },
    });
    expect(svg).toContain('font-family="Oswald"');
    expect(svg).toContain('<g opacity="0.5">');
    expect(svg).toContain('stroke="#abcdef" stroke-width="3"');
    expect(svg).toContain('rx="17"');
    expect(width).toBeGreaterThan(inLayout().width);
  });

  it('marca el saque del equipo que saca', () => {
    const serveOf = (serving: 'A' | 'B') =>
      contentBoxes(
        inLayout({
          state: { serving },
          visible: { score: false, setsWon: false, name: { A: false, B: false } },
          design: { sizes: { score: 48, name: 36, logo: 60 } },
        }).svg,
      ).find((box) => box.right - box.left < 20);
    const a = serveOf('A')!;
    const b = serveOf('B')!;
    if (layout === 'horizontal') expect(a.left).toBeLessThan(b.left);
    else expect(a.top).toBeLessThan(b.top);
  });
});

it('escapa los textos y los atributos', () => {
  const { svg } = draw({
    A: { name: 'A & <script>\u0000  "B"' },
    design: { border: { width: 1, color: '"/><script>' } },
  });
  expect(texts(svg)).toContain('A &amp; &lt;script&gt; &quot;B&quot;');
  expect(svg).toContain('stroke="&quot;/&gt;&lt;script&gt;"');
  expect(svg).not.toContain('<script');
});

describe('estado que se muestra', () => {
  it('antes del primer set es el inicial', () => {
    const log = logOf([], {
      score: s(3, 4),
      serving: 'B',
      timeouts: s(1, 0),
      previousSets: { kind: 'won', won: s(1, 0) },
    });
    expect(scoreboardState(log, currentState(log))).toEqual({
      score: s(3, 4),
      setsWon: s(1, 0),
      serving: 'B',
      timeouts: s(1, 0),
      maxTimeouts: 2,
      timeoutNotice: null,
    });
  });

  it('después es el del set', () => {
    const log = logOf([setStart({ maxTimeouts: 3 }), timeout('B'), ...points('ABB')], {
      score: s(9, 9),
      timeouts: s(2, 2),
    });
    expect(scoreboardState(log, currentState(log), 'B')).toEqual({
      score: s(1, 2),
      setsWon: s(0, 0),
      serving: 'B',
      timeouts: s(0, 1),
      maxTimeouts: 3,
      timeoutNotice: 'B',
    });
  });
});
