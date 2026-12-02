export function emptyState({ icon = '📭', title = 'Sin datos', text = '', actionLabel, onAction } = {}) {
  const div = document.createElement('div');
  div.className = 'state';
  div.innerHTML = `
    <div class="state__icon"></div>
    <h3 class="state__title"></h3>
    <p class="state__text"></p>
  `;
  div.querySelector('.state__icon').textContent = icon;
  div.querySelector('.state__title').textContent = title;
  div.querySelector('.state__text').textContent = text;
  if (actionLabel && onAction) {
    const btn = document.createElement('button');
    btn.className = 'btn btn-primary';
    btn.textContent = actionLabel;
    btn.addEventListener('click', onAction);
    div.appendChild(btn);
  }
  return div;
}
