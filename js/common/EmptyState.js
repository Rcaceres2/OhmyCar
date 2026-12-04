import { el } from '../utils/dom.js';

export function emptyState({ icon = '📭', title = 'Sin datos', text = '', actionLabel, onAction } = {}) {
  const div = el('div', { class: 'state' }, [
    el('div', { class: 'state__icon', text: icon }),
    el('h3', { class: 'state__title', text: title }),
    el('p', { class: 'state__text', text }),
  ]);
  if (actionLabel && onAction) {
    const btn = el('button', { class: 'btn btn-primary', text: actionLabel });
    btn.addEventListener('click', onAction);
    div.appendChild(btn);
  }
  return div;
}
