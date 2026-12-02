export function loadingState(message = 'Cargando…') {
  const div = document.createElement('div');
  div.className = 'state';
  div.innerHTML = `<div class="loading-spinner"></div><p class="state__text"></p>`;
  div.querySelector('.state__text').textContent = message;
  return div;
}
