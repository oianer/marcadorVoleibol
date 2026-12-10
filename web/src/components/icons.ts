/** Iconos de línea; toman el color del texto y los lectores de pantalla los ignoran. */
function icon(paths: string): SVGSVGElement {
  const template = document.createElement('template');
  template.innerHTML = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  return template.content.firstElementChild as SVGSVGElement;
}

export const undoIcon = (): SVGSVGElement =>
  icon('<path d="M9 14 5 10l4-4M5 10h11a4 4 0 0 1 0 8h-1"/>');

export const redoIcon = (): SVGSVGElement =>
  icon('<path d="m15 14 4-4-4-4M19 10H8a4 4 0 0 0 0 8h1"/>');

export const filmIcon = (): SVGSVGElement =>
  icon(
    '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 7.5h4M3 12h18M3 16.5h4M17 7.5h4M17 16.5h4"/>',
  );

export const shareIcon = (): SVGSVGElement =>
  icon(
    '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="m8.7 10.7 6.6-3.4M8.7 13.3l6.6 3.4"/>',
  );

export const volleyballIcon = (): SVGSVGElement =>
  icon(
    '<circle cx="12" cy="12" r="9"/><path d="M12 12a8 8 0 0 0 8 4M7.5 13.5A12 12 0 0 0 16 20M12 12a8 8 0 0 0-7.5 4.9M13 7.4A12 12 0 0 0 3.1 11.5M12 12a8 8 0 0 0-.5-8.9M15.5 15.1a12 12 0 0 0 1.4-10.6"/>',
  );
