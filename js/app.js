import { openDB } from './core/db.js';
import { applyTheme } from './core/storage.js';
import { Router } from './router.js';
import { OfflineBanner } from './common/OfflineBanner.js';
import { InstallPrompt } from './common/InstallPrompt.js';
import { initUpdateToast } from './common/UpdateToast.js';
import { showToast } from './common/Toast.js';

function setupNavigation() {
  const toggle = document.getElementById('navToggle');
  const nav = document.getElementById('appNav');
  if (!toggle || !nav) return;

  const setOpen = (open) => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  };

  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  window.addEventListener('hashchange', () => setOpen(false));
}

function setupDbWarning() {
  const onBlocked = () => {
    showToast('Otra pestaña tiene OhMyCar abierto con una versión anterior. Ciérrala y vuelve a intentarlo.', 'error', 12000);
  };
  window.addEventListener('ohm:db-blocked', onBlocked);
  return () => window.removeEventListener('ohm:db-blocked', onBlocked);
}

function setupPwa() {
  const cleanups = [];
  try {
    const app = document.getElementById('app');
    const offlineBanner = new OfflineBanner();
    if (app) app.prepend(offlineBanner.render());
    cleanups.push(() => offlineBanner.destroy());

    const header = document.querySelector('.app-header');
    const toggle = document.getElementById('navToggle');
    const installPrompt = new InstallPrompt();
    if (header) header.insertBefore(installPrompt.render(), toggle || header.querySelector('.app-nav'));
    cleanups.push(() => installPrompt.destroy());

    cleanups.push(initUpdateToast());
  } catch (err) {
    console.warn('No se pudo inicializar la PWA:', err);
  }

  return () => {
    cleanups.splice(0).reverse().forEach((fn) => {
      try { fn(); } catch (err) { console.warn('Error al limpiar la PWA:', err); }
    });
  };
}

document.addEventListener('DOMContentLoaded', async () => {
  const cleanupDbWarning = setupDbWarning();
  try {
    applyTheme();
    await openDB();

    setupNavigation();

    const router = new Router();
    router.init();

    const pwaCleanup = setupPwa();

    window.addEventListener('pagehide', (event) => {
      if (!event.persisted) {
        pwaCleanup();
        cleanupDbWarning();
      }
    });
  } catch (error) {
    console.error('Error al iniciar:', error);
    const app = document.getElementById('app');
    if (!app) return;

    const box = document.createElement('div');
    box.className = 'startup-error';
    box.style.cssText = 'padding: 24px; text-align: center;';

    const title = document.createElement('h2');
    title.textContent = 'No se pudo iniciar OhMyCar';

    const message = document.createElement('p');
    message.textContent = 'Recarga la página para intentarlo de nuevo. Si el problema continúa, cierra otras pestañas de la aplicación y vuelve a intentarlo.';

    const reloadBtn = document.createElement('button');
    reloadBtn.className = 'btn btn-primary';
    reloadBtn.textContent = 'Recargar';
    reloadBtn.addEventListener('click', () => window.location.reload());

    box.append(title, message, reloadBtn);

    if (['localhost', '127.0.0.1', '::1'].includes(window.location.hostname)) {
      const detail = document.createElement('pre');
      detail.style.cssText = 'margin-top: 16px; font-size: 12px; white-space: pre-wrap; color: #b91c1c;';
      detail.textContent = String(error?.message || error);
      box.appendChild(detail);
    }

    app.replaceChildren(box);
  }
});
