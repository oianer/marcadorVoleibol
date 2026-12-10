import { disclosureGroup } from '../components/disclosure';
import { element } from '../components/element';
import { field } from '../components/field';
import { createVersionLine } from '../components/version-line';
import { DISPUTED_HASH, followHash, LIVE_NEW_HASH } from './routes';

/** Portada de la web: anotar en directo, seguir un partido o hacer el marcador de uno disputado. */
export function createHomeView(): HTMLElement {
  const code = element('input', { name: 'code', autocomplete: 'off', autocapitalize: 'characters' });
  const follow = element(
    'form',
    { className: 'card form' },
    field('Código del partido', code),
    element('button', { className: 'primary' }, 'Seguir'),
  );
  follow.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = code.value.trim().toUpperCase();
    if (value) location.hash = followHash(value);
  });

  const disclosure = disclosureGroup();

  return element(
    'div',
    {},
    element(
      'div',
      { className: 'menu' },
      element('a', { className: 'button primary', href: LIVE_NEW_HASH }, 'Anotar un partido en directo'),
      ...disclosure('Seguir un partido', [follow], 'tone-follow').nodes,
      element('a', { className: 'button tone-played', href: DISPUTED_HASH }, 'Crear un marcador de un partido ya disputado'),
    ),
    createVersionLine(null),
  );
}
