import { dashboardView } from './modules/dashboard/dashboardView.js';
import { vehicleView } from './modules/vehicles/vehicleView.js';
import { vehicleDetailView } from './modules/vehicles/vehicleDetailView.js';
import { serviceView } from './modules/services/serviceView.js';
import { serviceFormView } from './modules/services/serviceFormView.js';
import { serviceDetailView } from './modules/services/serviceDetailView.js';
import { partsView } from './modules/parts/partsView.js';
import { partDetailView } from './modules/parts/partDetailView.js';
import { fuelView } from './modules/fuel/fuelView.js';
import { historyView } from './modules/history/historyView.js';
import { settingsView } from './modules/settings/settingsView.js';
import { userError } from './utils/errors.js';
import { el } from './utils/dom.js';

const ROUTES = {
  dashboard: {
    title: 'Resumen',
    nav: 'dashboard',
    view: (container) => dashboardView(container),
  },
  vehicles: {
    title: 'Vehículos',
    nav: 'vehicles',
    view: (container, { param }) => vehicleView(container, param),
  },
  vehicle: {
    title: 'Detalle de vehículo',
    nav: 'vehicles',
    view: (container, { param }) => vehicleDetailView(container, param),
  },
  services: {
    title: 'Servicios',
    nav: 'services',
    view: (container) => serviceView(container),
  },
  service: {
    title: ({ param, action }) =>
      param === 'new' ? 'Nuevo servicio'
        : action === 'edit' ? 'Editar servicio'
          : 'Servicio',
    nav: 'services',
    view: (container, { param, action }) => {
      if (param === 'new') return serviceFormView(container, 'new');
      if (action === 'edit') return serviceFormView(container, param);
      if (param) return serviceDetailView(container, param);
      window.location.hash = '#services';
    },
  },
  parts: {
    title: 'Repuestos',
    nav: 'parts',
    view: (container) => partsView(container),
  },
  part: {
    title: 'Repuesto',
    nav: 'parts',
    view: (container, { param }) => partDetailView(container, param),
  },
  fuel: {
    title: 'Combustible',
    nav: 'fuel',
    view: (container) => fuelView(container),
  },
  history: {
    title: 'Historial',
    nav: 'history',
    view: (container) => historyView(container),
  },
  settings: {
    title: 'Ajustes',
    nav: 'settings',
    view: (container) => settingsView(container),
  },
};

export class Router {
  constructor() {
    this.container = document.getElementById('view-container');
    this.currentCleanup = null;
  }

  init() {
    window.addEventListener('hashchange', () => this.handleRoute());
    this.handleRoute();
  }

  handleRoute() {
    const previous = this._queue || Promise.resolve();
    this._queue = previous.catch(() => {}).then(() => this._renderRoute());
    return this._queue;
  }

  async _renderRoute() {
    if (this.currentCleanup) {
      try {
        this.currentCleanup();
      } catch (err) {
        console.warn('Error al limpiar la vista anterior:', err);
      }
      this.currentCleanup = null;
    }
    this.container.replaceChildren();

    const hash = window.location.hash || '#dashboard';
    const segments = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    const name = segments[0] || 'dashboard';
    const route = ROUTES[name];
    const ctx = { param: segments[1], action: segments[2] };

    const title = route
      ? (typeof route.title === 'function' ? route.title(ctx) : route.title)
      : 'Resumen';
    document.title = `OhMyCar — ${title}`;
    this.updateNav(route ? route.nav : 'dashboard');

    try {
      if (!route) {
        this.showNotFound();
        return;
      }
      this.currentCleanup = await route.view(this.container, ctx);
    } catch (err) {
      console.error(err);
      this.container.replaceChildren();
      const state = document.createElement('div');
      state.className = 'state';
      const title = document.createElement('h3');
      title.textContent = 'No se pudo cargar la página';
      const message = document.createElement('p');
      message.textContent = userError(err, 'No se pudo cargar esta sección. Inténtalo de nuevo.');
      const link = document.createElement('a');
      link.href = '#dashboard';
      link.className = 'btn btn-primary';
      link.textContent = 'Volver al inicio';
      state.append(title, message, link);
      this.container.appendChild(state);
    }
    window.scrollTo(0, 0);
  }

  showNotFound() {
    this.container.replaceChildren(el('div', { class: 'state' }, [
      el('h3', { text: 'Esta página no existe' }),
      el('a', { href: '#dashboard', class: 'btn btn-primary', text: 'Ir al Resumen' }),
    ]));
  }

  updateNav(activeRoute) {
    document.querySelectorAll('.app-nav a[data-route]').forEach((link) => {
      const active = link.dataset.route === activeRoute;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }
}
