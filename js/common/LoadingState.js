import { el } from '../utils/dom.js';

export function loadingState(message = 'Cargando…') {
  return el('div', { class: 'state' }, [
    el('div', { class: 'loading-spinner' }),
    el('p', { class: 'state__text', text: message }),
  ]);
}
