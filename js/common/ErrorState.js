import { el } from '../utils/dom.js';

export function errorState({ title = 'Ocurrió un error', text = '', retryLabel = 'Reintentar', onRetry, linkTo = '#dashboard', linkLabel = 'Ir al Resumen' } = {}) {
  const div = el('div', { class: 'state' }, [
    el('div', { class: 'state__icon', text: '⚠️' }),
    el('h3', { class: 'state__title', text: title }),
    el('p', { class: 'state__text', text }),
  ]);
  if (onRetry) {
    const b = el('button', { class: 'btn btn-primary', text: retryLabel });
    b.addEventListener('click', onRetry);
    div.appendChild(b);
  }
  const link = el('a', { href: linkTo, class: 'btn btn-secondary state__link', text: linkLabel });
  div.appendChild(link);
  return div;
}
