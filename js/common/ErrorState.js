export function errorState({ title = 'Ocurrió un error', text = '', retryLabel = 'Reintentar', onRetry, linkTo = '#dashboard', linkLabel = 'Ir al Resumen' } = {}) {
  const div = document.createElement('div');
  div.className = 'state';
  div.innerHTML = `
    <div class="state__icon">⚠️</div>
    <h3 class="state__title"></h3>
    <p class="state__text"></p>
  `;
  div.querySelector('.state__title').textContent = title;
  div.querySelector('.state__text').textContent = text;
  if (onRetry) {
    const b = document.createElement('button');
    b.className = 'btn btn-primary';
    b.textContent = retryLabel;
    b.addEventListener('click', onRetry);
    div.appendChild(b);
  }
  const link = document.createElement('a');
  link.href = linkTo;
  link.className = 'btn btn-secondary';
  link.textContent = linkLabel;
  link.style.marginLeft = '8px';
  div.appendChild(link);
  return div;
}
