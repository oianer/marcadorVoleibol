import { FONT_FAMILIES } from '../domain/project';
import type { TextMeasurer } from '../domain/scoreboard-svg';

/** Grande, para que el redondeo no cuente. */
const SIZE = 1000;

/** Carga las tipografías del marcador, sin las que no se puede medir, y devuelve el medidor. */
export async function loadTextMeasurer(): Promise<TextMeasurer> {
  await Promise.all(FONT_FAMILIES.map((family) => document.fonts.load(`700 ${SIZE}px "${family}"`)));
  const context = document.createElement('canvas').getContext('2d');
  if (!context) throw new Error('El navegador no permite medir textos.');
  context.textRendering = 'geometricPrecision';
  return (text, fontFamily) => {
    context.font = `700 ${SIZE}px "${fontFamily}"`;
    return context.measureText(text).width / SIZE;
  };
}
