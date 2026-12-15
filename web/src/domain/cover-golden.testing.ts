// Casos de la prueba de oro de la portada «Clásica» (P1): el SVG de `cover-golden.json` es el que
// dibujaba la portada antes de pasar a elementos, y debe seguir saliendo igual.
import { createDesign } from './create-project';
import { presentationSample } from './presentation.testing';
import type { PresentationSource } from './presentation-svg';
import type { MatchInfo, ScoreboardDesign, Team } from './project';
import type { TextMeasurer } from './scoreboard-svg';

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

const long = 'Campeonato de Euskadi de clubes de voleibol femenino '.repeat(3);

export const GOLDEN_SOURCES: Readonly<Record<string, PresentationSource>> = {
  'todos los datos': sourceOf(),
  'sin lugar': sourceOf({ match: { venue: '' } }),
  'sin hora': sourceOf({ match: { time: '' } }),
  'sin fecha': sourceOf({ match: { date: '' } }),
  'sin competición ni categoría': sourceOf({ match: { competition: ' ', category: '' } }),
  'solo con el nombre': sourceOf({
    match: { competition: '', category: '', date: '', time: '', venue: '', note: '' },
  }),
  'equipo sin escudo': sourceOf({ B: { logo: null } }),
  'sin escudos': sourceOf({ A: { logo: null }, B: { logo: null } }),
  'textos largos': sourceOf({
    match: { name: long, competition: long, venue: long, note: long },
    A: { name: long },
    B: { name: long },
  }),
  'otra tipografía y colores': sourceOf({
    design: {
      fontFamily: 'Oswald',
      colors: { primary: '#111111', secondary: '#222222', background: '#333333', text: '#444444' },
    },
  }),
  'con los colores de los equipos': sourceOf({ design: { useTeamColors: true } }),
  'sin los colores de los equipos': sourceOf({ design: { useTeamColors: false } }),
  'sin nombre de equipo': sourceOf({ A: { name: '' } }),
};

export const GOLDEN_MEASURES: Readonly<Record<string, TextMeasurer>> = {
  'medio por carácter': (text) => text.length * 0.5,
  irregular: (text) => [...text].reduce((sum, char) => sum + 0.3 + ((char.codePointAt(0) ?? 0) % 7) / 10, 0),
};
