import { servicesRepo } from '../../core/repositories/servicesRepo.js';
import { fuelLogsRepo } from '../../core/repositories/fuelLogsRepo.js';
import { vehiclesRepo } from '../../core/repositories/vehiclesRepo.js';
import { partsRepo } from '../../core/repositories/partsRepo.js';
import { computeServiceTotal } from '../../domain/serviceTotals.js';
import { formatCurrency, formatDistance } from '../../utils/format.js';
import { formatDateTime } from '../../utils/dates.js';
import { loadingState } from '../../common/LoadingState.js';
import { emptyState } from '../../common/EmptyState.js';
import { errorState } from '../../common/ErrorState.js';
import { pageHeader, contentSlot, filterBar as filterBarEl, formGroup, statsGrid, statCard, list, listItem, badge, } from '../../common/ui.js';
import { userError } from '../../utils/errors.js';
import { el } from '../../utils/dom.js';

export async function historyView(container) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando historial…'));
  let services = [], fuelLogs = [], vehicles = [], parts = [];
  const filters = { vehicleId: '', kind: '', from: '', to: '', q: '' };

  async function reload() {
    try {
      [services, fuelLogs, vehicles, parts] = await Promise.all([
        servicesRepo.getAll(),
        fuelLogsRepo.getAll(),
        vehiclesRepo.getAll(),
        partsRepo.getAll(),
      ]);
      render();
    } catch (err) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Error', text: userError(err), onRetry: reload }));
    }
  }

  function render() {
    container.replaceChildren();
    container.appendChild(pageHeader('Historial'));

    const partsById = new Map(parts.map((p) => [p.id, p]));
    const vehicleSel = el('select', { dataset: { f: 'vehicleId' } }, [
      el('option', { value: '', text: 'Todos' }),
      ...vehicles.map((v) => el('option', { value: String(v.id), text: v.alias })),
    ]);
    const kindSel = el('select', { dataset: { f: 'kind' } }, [
      el('option', { value: '', text: 'Todos' }),
      el('option', { value: 'service', text: 'Servicio' }),
      el('option', { value: 'fuel', text: 'Combustible' }),
    ]);
    const fromInp = el('input', { type: 'date', dataset: { f: 'from' } });
    const toInp = el('input', { type: 'date', dataset: { f: 'to' } });
    const qInp = el('input', { type: 'text', dataset: { f: 'q' }, placeholder: 'Descripción, taller, estación, notas' });

    const filter = filterBarEl([
      formGroup('Vehículo', vehicleSel),
      formGroup('Tipo', kindSel),
      formGroup('Desde', fromInp),
      formGroup('Hasta', toInp),
      formGroup('Buscar', qInp),
    ]);
    container.appendChild(filter);

    filter.querySelectorAll('[data-f]').forEach((input) => {
      input.value = filters[input.dataset.f] || '';
      input.addEventListener('input', () => { filters[input.dataset.f] = input.value; renderList(partsById); });
    });

    container.appendChild(contentSlot({ id: 'history-list' }));
    renderList(partsById);
  }

  function renderList(partsById) {
    const wrap = document.getElementById('history-list');
    if (!wrap) return;
    wrap.replaceChildren();
    const q = (filters.q || '').toLowerCase();
    const inRange = (d) => {
      if (!filters.from && !filters.to) return true;
      if (!d) return false;
      const day = String(d).slice(0, 10);
      return (!filters.from || day >= filters.from) && (!filters.to || day <= filters.to);
    };
    const items = [];

    services.forEach((s) => {
      if (filters.vehicleId && String(s.vehicleId) !== String(filters.vehicleId)) return;
      if (filters.kind && filters.kind !== 'service') return;
      if (!inRange(s.date)) return;
      const hay = `${s.description || ''} ${s.workshop || ''} ${s.notes || ''}`.toLowerCase();
      if (q && !hay.includes(q)) return;
      items.push({
        kind: 'service',
        id: s.id,
        date: s.date,
        vehicleId: s.vehicleId,
        odometer: s.odometer,
        status: s.status,
        cost: s.status === 'pending' ? 0 : computeServiceTotal(s, partsById),
        data: s
      });
    });

    fuelLogs.forEach((f) => {
      if (filters.vehicleId && String(f.vehicleId) !== String(filters.vehicleId)) return;
      if (filters.kind && filters.kind !== 'fuel') return;
      if (!inRange(f.date)) return;
      const hay = `${f.station || ''} ${f.notes || ''}`.toLowerCase();
      if (q && !hay.includes(q)) return;
      items.push({
        kind: 'fuel',
        id: f.id,
        date: f.date,
        vehicleId: f.vehicleId,
        odometer: f.odometer,
        status: 'completed',
        cost: Number(f.totalCost) || 0,
        data: f
      });
    });

    items.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    const totalGeneral = items.reduce((a, i) => a + i.cost, 0);
    const totalServices = items.filter((i) => i.kind === 'service').reduce((a, i) => a + i.cost, 0);
    const totalFuel = items.filter((i) => i.kind === 'fuel').reduce((a, i) => a + i.cost, 0);

    wrap.appendChild(statsGrid([
      statCard('Total general', formatCurrency(totalGeneral)),
      statCard('Servicios', formatCurrency(totalServices)),
      statCard('Combustible', formatCurrency(totalFuel)),
    ]));

    if (items.length === 0) {
      wrap.appendChild(emptyState({ icon: '📅', title: 'Sin registros', text: 'No hay registros para los filtros aplicados.' }));
      return;
    }

    wrap.appendChild(list(items.map((i) => {
      const v = vehicles.find((x) => x.id === i.vehicleId);
      return listItem({
        title: [
          badge(i.kind === 'service' ? 'Servicio' : 'Combustible', i.kind),
          ' ',
          i.kind === 'service' && i.status === 'pending' ? badge('Pendiente', 'pending') : null,
          i.kind === 'service' && i.status === 'pending' ? ' ' : null,
          v ? v.alias : 'Vehículo',
        ],
        meta: `${formatDateTime(i.date)} · ${i.odometer != null ? formatDistance(i.odometer) : '—'} · ${i.kind === 'service' && i.status === 'pending' ? 'Pendiente de costo' : formatCurrency(i.cost)}`,
      });
    })));
  }

  await reload();
  return () => {};
}
