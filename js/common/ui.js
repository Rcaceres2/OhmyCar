import { el, append } from '../utils/dom.js';

export function pageHeader(title, action = null) {
  const header = el('div', { class: 'section-header' }, [el('h1', { text: title })]);
  if (action) header.appendChild(action);
  return header;
}

export function sectionHeader(title, action = null) {
  const header = el('div', { class: 'section-header section-header--sub' }, [el('h2', { text: title })]);
  if (action) header.appendChild(action);
  return header;
}

export function backHeader({ href, title, subtitle, action = null, backText = '← Volver' }) {
  const info = el('div', {}, [
    backLink(href, backText),
    el('h1', { text: title }),
    subtitle != null ? el('p', { class: 'text-muted', text: subtitle }) : null,
  ]);
  const header = el('div', { class: 'section-header' }, [info]);
  if (action) header.appendChild(action);
  return header;
}

export function backLink(href, text = '← Volver') {
  return el('a', { href, class: 'btn btn-secondary btn-sm back-link', text });
}

export function heading(text, level = 'h2') {
  return el(level, { text });
}


export function badge(text, variant = '') {
  return el('span', { class: variant ? `badge badge--${variant}` : 'badge', text });
}

export function card(children = [], { className = '', ...props } = {}) {
  const classes = ['card'];
  if (className) classes.push(className);
  return el('div', { class: classes.join(' '), ...props }, children);
}

export function cardGrid(items = []) {
  return el('div', { class: 'card-grid' }, items);
}

export function statsGrid(cards = []) {
  return el('div', { class: 'stats-grid' }, cards);
}

export function statCard(label, value, { className = '' } = {}) {
  const classes = ['card', 'stat-card'];
  if (className) classes.push(className);
  return el('div', { class: classes.join(' ') }, [
    el('div', { class: 'stat-card__label', text: label }),
    el('div', { class: 'stat-card__value', text: value }),
  ]);
}

export function detailGrid(items = []) {
  return el('div', { class: 'detail-grid' }, items);
}

export function detailItem(label, value, { valueEl = null } = {}) {
  const holder = valueEl || el('div', { class: 'detail-item__value' });
  if (value != null && !valueEl) {
    if (value instanceof Node) holder.appendChild(value);
    else holder.textContent = String(value);
  }
  return el('div', { class: 'detail-item' }, [
    el('div', { class: 'detail-item__label', text: label }),
    holder,
  ]);
}

export function detailBlock(label, value, opts = {}) {
  const item = detailItem(label, value, opts);
  item.classList.add(opts.large ? 'detail-item--spaced-lg' : 'detail-item--spaced');
  return item;
}

export function detailValue(props = {}) {
  return el('div', { class: 'detail-item__value', ...props });
}

export function list(items = []) {
  return el('div', { class: 'list' }, items);
}

export function listItem({ title, meta, actions = [], plain = false }) {
  const titleEl = el('div', { class: 'list-item__title' });
  if (Array.isArray(title)) append(titleEl, title);
  else if (title != null) titleEl.textContent = String(title);

  const main = el('div', { class: 'list-item__main' }, [
    titleEl,
    meta != null ? el('div', { class: 'list-item__meta', text: meta }) : null,
  ]);

  const classes = ['list-item'];
  if (plain) classes.push('list-item--plain');
  const item = el('div', { class: classes.join(' ') }, [main]);
  if (actions.length) item.appendChild(el('div', { class: 'list-item__actions' }, actions));
  return item;
}

export function vehicleCard({ image, alt, title, archived = false, brand, model, year, type, fuelType, odometer, actions = [] }) {
  return el('div', { class: 'card vehicle-card' }, [
    el('img', { class: 'vehicle-card__image', src: image, alt }),
    el('div', { class: 'vehicle-card__body' }, [
      el('div', { class: 'vehicle-card__title' }, [
        title,
        archived ? ' ' : null,
        archived ? el('span', { class: 'badge', text: 'Archivado' }) : null,
      ]),
      el('div', { class: 'vehicle-card__meta', text: `${brand} ${model} · ${year}` }),
      el('div', { class: 'vehicle-card__meta', text: `${type} · ${fuelType}` }),
      el('div', { class: 'vehicle-card__meta', text: `Odómetro: ${odometer}` }),
      el('div', { class: 'vehicle-card__actions' }, actions),
    ]),
  ]);
}

export function chartGrid(items = []) {
  return el('div', { class: 'chart-grid' }, items);
}

export function filterBar(children = [], { flush = false } = {}) {
  return el('div', { class: flush ? 'filter-bar filter-bar--flush' : 'filter-bar' }, children);
}

export function stateMessage(text) {
  return el('div', { class: 'state' }, [
    el('p', { class: 'state__text', text }),
  ]);
}

export function form(children = [], props = {}) {
  return el('form', { ...props }, children);
}

export function formRow(children = [], { className = '', ...props } = {}) {
  const classes = ['form-row'];
  if (className) classes.push(className);
  return el('div', { class: classes.join(' '), ...props }, children);
}

export function formGroup(labelText, control, { forId, error = false, className = '', ...props } = {}) {
  const classes = ['form-group'];
  if (className) classes.push(className);
  const children = [];
  if (labelText != null) children.push(el('label', forId ? { for: forId, text: labelText } : { text: labelText }));
  if (Array.isArray(control)) children.push(...control);
  else children.push(control);
  if (error) children.push(el('div', { class: 'form-error' }));
  return el('div', { class: classes.join(' '), ...props }, children);
}

export function formSectionTitle(title) {
  return el('h3', { class: 'form-section-title', text: title });
}

export function buttonBar(buttons = [], { className = '' } = {}) {
  const classes = [];
  if (className) classes.push(className);
  return el('div', { class: classes.join(' ') }, buttons);
}

export function actionButton(text, { variant = 'secondary', size = null, onClick, dataset } = {}) {
  const classes = ['btn', `btn-${variant}`];
  if (size) classes.push(`btn-${size}`);
  const button = el('button', { class: classes.join(' '), text, dataset });
  if (onClick) button.addEventListener('click', onClick);
  return button;
}

export function linkButton(href, text, { variant = 'secondary', size = 'sm', className = '' } = {}) {
  const classes = ['btn', `btn-${variant}`];
  if (size) classes.push(`btn-${size}`);
  if (className) classes.push(className);
  return el('a', { href, class: classes.join(' '), text });
}

export function contentSlot(props = {}) {
  return el('div', props);
}
