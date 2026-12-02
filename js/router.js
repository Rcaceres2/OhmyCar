const NAV_ROUTE = {
  dashboard: 'dashboard',
  vehicles: 'vehicles',
  vehicle: 'vehicles',
  services: 'services',
  service: 'services',
  parts: 'parts',
  part: 'parts',
  fuel: 'fuel',
  history: 'history',
  settings: 'settings',
};

export class Router {
  constructor() {
    this.container = document.getElementById('view-container');
    this.currentCleanup = null;
    this.titles = {
      dashboard: 'Resumen', vehicles: 'Vehículos', vehicle: 'Detalle de vehículo',
      services: 'Servicios', service: 'Servicio', parts: 'Repuestos', part: 'Repuesto',
      fuel: 'Combustible', history: 'Historial', settings: 'Ajustes'
    };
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
}
