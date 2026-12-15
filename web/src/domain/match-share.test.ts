import { describe, expect, it } from 'vitest';
import { closeSet, createLiveMatch, endMatch, scorePoint, startNextSet, type LiveMatch } from './live-match';
import { historyLink, historyText, matchShare, shareFileName } from './match-share';

const at = (seconds: number) => new Date(2026, 11, 11, 11, 0, seconds);

const match = (A: string, B: string): LiveMatch => {
  let current = createLiveMatch({ teams: { A: { name: A, color: '#1d4ed8' }, B: { name: B, color: '#b91c1c' } }, bestOf: 3, firstServe: 'A' }, at(0));
  for (let set = 0; set < 2; set++) {
    for (let i = 0; i < 25; i++) current = scorePoint(current, 'A', at(60 + set * 2000 + i * 30));
    current = closeSet(current, at(60 + set * 2000 + 800));
  }
  return current;
};

describe('compartir el partido', () => {
  it('lleva los sets ganados y las estadísticas', () => {
    const share = matchShare(match('Peñón', 'Ugao'));
    expect(share.setsWon).toEqual({ A: 2, B: 0 });
    expect(share.stats.sets).toHaveLength(2);
  });

  it('nombra los archivos con la fecha del primer punto y los equipos', () => {
    const share = matchShare(match('Peñón', 'Ugao'));
    expect(shareFileName(share, 'png')).toBe('2026-12-11 Peñón - Ugao.png');
    expect(shareFileName(share, 'pdf')).toBe('2026-12-11 Peñón - Ugao.pdf');
  });

  it('quita del nombre los caracteres que no valen en un archivo', () => {
    expect(shareFileName(matchShare(match('A/B: "1"', 'C?')), 'pdf')).toBe('2026-12-11 A B 1 - C.pdf');
  });

  it('comparte el enlace de seguir como historial', () => {
    const link = historyLink('https://marcador.rotamos.es', 'K7M4QX');
    expect(link).toBe('https://marcador.rotamos.es/v/K7M4QX');
    expect(historyText(match('Peñón', 'Ugao').teams, link)).toBe(
      'Resultado del partido Peñón – Ugao: https://marcador.rotamos.es/v/K7M4QX',
    );
  });
});

describe('compartir un amistoso empatado', () => {
  const tied = (): LiveMatch => {
    let current = createLiveMatch({ teams: { A: { name: 'Peñón', color: '#1d4ed8' }, B: { name: 'Ugao', color: '#b91c1c' } }, bestOf: 'friendly', firstServe: 'A' }, at(0));
    current = closeSet(scorePoint(current, 'A', at(10)), at(20));
    current = startNextSet(current, 'B', at(30));
    current = closeSet(scorePoint(current, 'B', at(40)), at(50));
    return endMatch(current, at(60));
  };

  it('dice que es un empate y no hay ganador', () => {
    const share = matchShare(tied());
    expect(share.setsWon).toEqual({ A: 1, B: 1 });
    expect(share.draw).toBe(true);
  });

  it('un partido con ganador no es un empate', () => {
    expect(matchShare(match('Peñón', 'Ugao')).draw).toBe(false);
  });

  it('el texto del historial lo dice', () => {
    const link = historyLink('https://marcador.rotamos.es', 'K7M4QX');
    expect(historyText(tied().teams, link, true)).toBe(
      'Resultado del partido Peñón – Ugao (empate): https://marcador.rotamos.es/v/K7M4QX',
    );
  });
});
