async function boot() {

  document.getElementById('navToggle')?.addEventListener('click', () => {
    const nav = document.getElementById('appNav');
    const btn = document.getElementById('navToggle');
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });

  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('../sw.js');
    } catch (err) {
      console.warn('Service Worker no registrado:', err);
    }
  }
}
