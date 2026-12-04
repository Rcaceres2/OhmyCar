import { vehiclesRepo } from '../../core/repositories/vehiclesRepo.js';
import { servicesRepo } from '../../core/repositories/servicesRepo.js';
import { fuelLogsRepo } from '../../core/repositories/fuelLogsRepo.js';
import { partsRepo } from '../../core/repositories/partsRepo.js';
import { computeServiceTotal } from '../../domain/serviceTotals.js';
import { formatCurrency, formatDistance } from '../../utils/format.js';
import { formatDate } from '../../utils/dates.js';
import { loadingState } from '../../common/LoadingState.js';
import { errorState } from '../../common/ErrorState.js';
import { emptyState } from '../../common/EmptyState.js';
import { backHeader, card, detailGrid, detailItem, detailBlock, sectionHeader, list, listItem, badge, } from '../../common/ui.js';
import { userError } from '../../utils/errors.js';
import { el } from '../../utils/dom.js';
import { vehicleImageFor } from '../../data/vehicleImages.js';

export async function vehicleDetailView(container, id) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando vehículo…'));
  try {
    const vehicle = await vehiclesRepo.getById(id);
    if (!vehicle) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Vehículo no encontrado', text: `No existe un vehículo con ID ${id}.` }));
      return;
    }
    const [allServices, allFuel, allParts] = await Promise.all([
      servicesRepo.getAll(), fuelLogsRepo.getAll(), partsRepo.getAll()
    ]);

    const services = allServices.filter((s) => s.vehicleId === vehicle.id);
    const fuel = allFuel.filter((f) => f.vehicleId === vehicle.id);
    const parts = allParts.filter((p) => p.vehicleId === vehicle.id);
    const partsById = new Map(allParts.map((p) => [p.id, p]));

    const totalServices = services.reduce((a, s) => a + computeServiceTotal(s, partsById), 0);
    const totalFuel = fuel.reduce((a, f) => a + (Number(f.totalCost) || 0), 0);

    container.replaceChildren();
    container.appendChild(backHeader({
      href: '#vehicles',
      title: vehicle.alias,
      subtitle: `${vehicle.brand} ${vehicle.model} · ${vehicle.year} · ${vehicle.type} · ${vehicle.fuelType}`,
    }));

    const detail = card([
      el('img', {
        class: 'vehicle-detail__image',
        src: vehicleImageFor(vehicle),
        alt: `${vehicle.brand} ${vehicle.model}`,
      }),
      detailGrid([
        detailItem('Placa', vehicle.plate || '—'),
        detailItem('Odómetro', formatDistance(vehicle.odometer)),
        detailItem('Estado', vehicle.active ? 'Activo' : 'Archivado'),
        detailItem('Fecha de registro', formatDate(vehicle.createdAt)),
        detailItem('Servicios', `${services.length} (${formatCurrency(totalServices)})`),
        detailItem('Cargas', `${fuel.length} (${formatCurrency(totalFuel)})`),
      ]),
      vehicle.notes ? detailBlock('Notas', vehicle.notes) : null,
    ]);
    container.appendChild(detail);

    container.appendChild(sectionHeader('Historial resumido'));

    const all = [
      ...services.map((s) => ({ kind: 'service', id: s.id, date: s.date, label: s.type === 'maintenance' ? 'Mantenimiento' : 'Reparación', status: s.status, cost: computeServiceTotal(s, partsById), odometer: s.odometer })),
      ...fuel.map((f) => ({ kind: 'fuel', id: f.id, date: f.date, label: 'Combustible', status: 'completed', cost: Number(f.totalCost) || 0, odometer: f.odometer })),
    ].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    if (all.length === 0) {
      container.appendChild(emptyState({ icon: '📋', title: 'Sin historial', text: 'Este vehículo aún no tiene registros.' }));
    } else {
      container.appendChild(list(all.map((r) => listItem({
        title: [
          badge(r.kind === 'service' ? 'Servicio' : 'Combustible', r.kind),
          ' ',
          r.status === 'pending' ? badge('Pendiente', 'pending') : null,
          r.status === 'pending' ? ' ' : null,
          r.label,
        ],
        meta: `${formatDate(r.date)} · ${r.odometer != null ? formatDistance(r.odometer) : '—'} · ${formatCurrency(r.cost)}`,
      }))));
    }

    if (parts.length > 0) {
      container.appendChild(sectionHeader(`Repuestos (${parts.length})`));
      container.appendChild(list(parts.map((p) => listItem({
        title: p.name,
        meta: `${p.category} · ${formatCurrency(p.totalCost)}`,
      }))));
    }
  } catch (err) {
    container.replaceChildren();
    container.appendChild(errorState({ title: 'Error al cargar', text: userError(err) }));
  }
  return () => {};
}
