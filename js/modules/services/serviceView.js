import { servicesRepo } from '../../core/repositories/servicesRepo.js';
import { vehiclesRepo } from '../../core/repositories/vehiclesRepo.js';
import { partsRepo } from '../../core/repositories/partsRepo.js';
import { fuelLogsRepo } from '../../core/repositories/fuelLogsRepo.js';
import { computeServiceTotal } from '../../domain/serviceTotals.js';
import { odometerAfterDelete } from '../../domain/odometer.js';
import { formatCurrency, formatDistance } from '../../utils/format.js';
import { formatDate } from '../../utils/dates.js';
import { confirmDialog } from '../../common/ConfirmDialog.js';
import { showToast } from '../../common/Toast.js';
import { loadingState } from '../../common/LoadingState.js';
import { emptyState } from '../../common/EmptyState.js';
import { errorState } from '../../common/ErrorState.js';
import { FilterBar } from '../../common/FilterBar.js';
import { pageHeader, contentSlot, list, listItem, badge, actionButton, } from '../../common/ui.js';
import { userError } from '../../utils/errors.js';

const CATEGORIES = ['Motor', 'Frenos', 'Neumáticos', 'Fluidos', 'Eléctrico', 'Suspensión', 'Transmisión', 'General'];

export async function serviceView(container) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando servicios…'));
  let services = [], vehicles = [], parts = [], fuelLogs = [];
  const partsById = new Map();
  const filters = { vehicleId: '', type: '', category: '', status: '', q: '' };
  let filterBar = null;

  async function reload() {
    try {
      [services, vehicles, parts, fuelLogs] = await Promise.all([
        servicesRepo.getAll(), vehiclesRepo.getAll(), partsRepo.getAll(), fuelLogsRepo.getAll(),
      ]);
      partsById.clear();
      parts.forEach((p) => partsById.set(p.id, p));
      render();
    } catch (err) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Error', text: userError(err), onRetry: reload }));
    }
  }

  function render() {
    container.replaceChildren();
    const addBtn = actionButton('+ Nuevo servicio', {
      variant: 'primary',
      onClick: () => { location.hash = '#service/new'; },
    });
    container.appendChild(pageHeader('Servicios', addBtn));

    filterBar = new FilterBar({
      fields: [
        { name: 'vehicleId', label: 'Vehículo', type: 'select', options: vehicles.map((v) => ({ value: v.id, label: v.alias })) },
        { name: 'type', label: 'Tipo', type: 'select', options: [{ value: 'maintenance', label: 'Mantenimiento' }, { value: 'repair', label: 'Reparación' }] },
        { name: 'category', label: 'Categoría', type: 'select', options: CATEGORIES.map((c) => ({ value: c, label: c })) },
        { name: 'status', label: 'Estado', type: 'select', options: [{ value: 'completed', label: 'Completado' }, { value: 'pending', label: 'Pendiente' }] },
        { name: 'q', label: 'Buscar', type: 'text', placeholder: 'Descripción, taller o notas' },
      ],
      onChange: (values) => { Object.assign(filters, values); renderList(); },
    });
    filterBar.values = { ...filters };
    container.appendChild(filterBar.render());

    container.appendChild(contentSlot({ id: 'services-list' }));
    renderList();
  }

  function renderList() {
    const wrap = document.getElementById('services-list');
    if (!wrap) return;
    wrap.replaceChildren();
    const q = (filters.q || '').toLowerCase();
    const filtered = services.filter((s) => {
      if (filters.vehicleId && String(s.vehicleId) !== String(filters.vehicleId)) return false;
      if (filters.type && s.type !== filters.type) return false;
      if (filters.category && s.category !== filters.category) return false;
      if (filters.status && s.status !== filters.status) return false;
      if (q && !`${s.description || ''} ${s.workshop || ''} ${s.notes || ''}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    if (filtered.length === 0) {
      wrap.appendChild(emptyState({ icon: '🔧', title: 'Sin servicios', text: 'No hay servicios que coincidan.', actionLabel: 'Nuevo servicio', onAction: () => { location.hash = '#service/new'; } }));
      return;
    }

    wrap.appendChild(list(filtered.map((s) => {
      const v = vehicles.find((x) => x.id === s.vehicleId);
      const total = computeServiceTotal(s, partsById);
      return listItem({
        title: [
          badge(s.status === 'pending' ? 'Pendiente' : 'Completado', s.status === 'pending' ? 'pending' : 'completed'),
          ' ',
          `${s.type === 'maintenance' ? 'Mantenimiento' : 'Reparación'} · ${s.category}`,
          v ? ` — ${v.alias}` : '',
        ],
        meta: `${formatDate(s.date)} · ${formatDistance(s.odometer)} · ${formatCurrency(total)}${s.workshop ? ' · ' + s.workshop : ''}`,
        actions: [
          actionButton('Ver', { size: 'sm', onClick: () => { location.hash = `#service/${s.id}`; } }),
          actionButton('Eliminar', { variant: 'danger', size: 'sm', onClick: () => del(s) }),
        ],
      });
    })));
  }

  async function del(s) {
    const ok = await confirmDialog({ title: 'Eliminar servicio', message: 'Se eliminará el servicio. Los repuestos asociados quedarán pendientes.', confirmText: 'Eliminar', danger: true });
    if (!ok) return;
    try {
      await servicesRepo.delete(s.id);
      const vehicle = vehicles.find((x) => x.id === s.vehicleId);
      const remaining = services.filter((x) => String(x.id) !== String(s.id));
      const target = odometerAfterDelete(vehicle, s, remaining, fuelLogs);
      if (target !== null) await vehiclesRepo.update(vehicle.id, { odometer: target });
      showToast('Servicio eliminado', 'success');
      await reload();
    } catch (err) { showToast(userError(err), 'error'); }
  }

  await reload();
  return () => { if (filterBar) filterBar.destroy(); };
}
