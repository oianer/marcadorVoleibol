import { element } from '../components/element';
import { HOME_HASH } from './routes';

/** Seguir un partido por su código. De momento solo recoge el código: la consulta llega después. */
export function createFollowView(code: string): HTMLElement {
  return element(
    'div',
    { className: 'live-message' },
    element('h2', {}, 'Seguir un partido'),
    element('p', {}, `Todavía no se puede seguir el partido ${code}: esta parte aún no está disponible.`),
    element('a', { className: 'button', href: HOME_HASH }, 'Volver al inicio'),
  );
}
