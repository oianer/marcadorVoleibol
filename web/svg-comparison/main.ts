// Muestras del marcador para scripts/compare_svg.py. No forma parte de la aplicación.
import '../src/styles/fonts.css';
import { createDesign, createProject } from '../src/domain/create-project';
import { FONT_FAMILIES, type TeamLogo } from '../src/domain/project';
import { placeScoreboard } from '../src/domain/scoreboard-placement';
import { drawScoreboard } from '../src/domain/scoreboard-svg';
import { withScoreboardLogos } from '../src/services/scoreboard-logos';
import { loadTextMeasurer } from '../src/services/text-measurer';

const measure = await loadTextMeasurer();
const { teams } = createProject({ name: 'Comparación' });
const logos = { A: drawLogo(1024, 1024), B: drawLogo(300, 700) };
const samples: object[] = [];
// En columnas: Chrome no captura páginas de más de 16384 píxeles.
const COLUMN_HEIGHT = 12_000;
let x = 0;
let y = 0;
let columnWidth = 0;

for (const fontFamily of FONT_FAMILIES) {
  for (const layout of ['horizontal', 'compact'] as const) {
    for (const variant of ['normal', 'flat', 'adorned', 'timeout', 'sets', 'end'] as const) {
      const adorned = variant === 'adorned';
      // Con el máximo de marcas y el letrero encima.
      const inTimeout = variant === 'timeout';
      // Con sets anteriores: tres de los cuatro que reserva la imagen.
      const withSets = variant === 'sets';
      // Con el partido terminado y los sets ganados ocultos.
      const ended = variant === 'end';
      // Los diseños nuevos llevan el acabado televisivo; este, el de antes.
      const flat = variant === 'flat';
      const base = createDesign('');
      const design = {
        ...base,
        layout,
        fontFamily,
        ...(flat && { finish: 'flat' as const }),
        ...(adorned && {
          useTeamColors: false,
          opacity: 0.8,
          border: { width: 3, color: '#ff00ff' },
          radius: 24,
          gap: 3,
        }),
        ...(withSets && {
          visible: { ...base.visible, previousSets: true },
          border: { width: 2, color: '#ffffff' },
          position: { ...base.position, anchor: 'bottom-right' as const },
        }),
        ...(ended && {
          visible: { ...base.visible, setsWon: false, timeoutNotice: false, previousSets: true },
        }),
        ...(inTimeout && { position: { ...base.position, anchor: 'bottom-left' as const } }),
      };
      const named = {
        A: {
          ...teams.A,
          name: adorned ? 'Club Deportivo Voleibol Ñuñoa & Compañía de Aquí' : 'AVÍA Toñi',
          abbreviation: 'AVÍ',
          logo: logos.A,
        },
        B: { ...teams.B, name: 'Güímar “Tyfi”', abbreviation: 'GÜÍ', logo: logos.B },
      };
      const state = {
        score: { A: 24, B: 17 },
        setsWon: { A: 2, B: 0 },
        serving: 'A',
        timeouts: { A: 1, B: 0 },
        maxTimeouts: inTimeout ? 5 : 2,
        timeoutNotice: inTimeout || withSets ? 'A' : null,
        resultsBefore: [
          { score: { A: 25, B: 21 }, winner: 'A' },
          { score: { A: 22, B: 25 }, winner: 'B' },
          { score: { A: 31, B: 29 }, winner: 'A' },
        ],
        matchEnd: ended ? 'A' : null,
      } as const;
      const drawing = drawScoreboard(
        design,
        await withScoreboardLogos(named, design),
        state,
        measure,
        { marks: state.maxTimeouts, results: 4, matchEnd: ended },
      );
      for (const video of [
        { width: 1280, height: 720 },
        { width: 1920, height: 1080 },
        { width: 3840, height: 2160 },
      ]) {
        const { width, height } = placeScoreboard(drawing, design, video);
        if (y > 0 && y + height > COLUMN_HEIGHT) {
          x += columnWidth + 10;
          y = columnWidth = 0;
        }
        columnWidth = Math.max(columnWidth, width);
        const holder = document.createElement('div');
        holder.innerHTML = drawing.svg;
        const svg = holder.querySelector('svg')!;
        svg.style.left = `${x}px`;
        svg.style.top = `${y}px`;
        svg.setAttribute('width', String(width));
        svg.setAttribute('height', String(height));
        document.body.append(svg);
        const name = `${fontFamily} ${layout} ${variant} ${video.height}`;
        samples.push({ name, svg: drawing.svg, x, y, width, height });
        y += height + 10;
      }
    }
  }
}

// En base64 para que el volcado de la página no altere el contenido.
const bytes = new TextEncoder().encode(JSON.stringify(samples));
const data = document.createElement('script');
data.type = 'application/json';
data.id = 'samples';
let binary = '';
for (const byte of bytes) binary += String.fromCharCode(byte);
data.textContent = btoa(binary);
document.body.append(data);

/** Con detalle fino, para que se note cómo reduce cada motor. */
function drawLogo(width: number, height: number): TeamLogo {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
  context.clip();
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#008844';
  for (let x = -height; x < width; x += 14) {
    context.setTransform(1, 0, 0.4, 1, x, 0);
    context.fillRect(0, 0, 5, height);
  }
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = '#cc0022';
  context.fillRect(width * 0.3, height * 0.3, width * 0.4, height * 0.4);
  const binary = atob(canvas.toDataURL().split(',')[1]!);
  return { png: Uint8Array.from(binary, (char) => char.charCodeAt(0)), width, height };
}
