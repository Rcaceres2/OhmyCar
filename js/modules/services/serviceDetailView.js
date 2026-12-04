import { servicesRepo } from '../../core/repositories/servicesRepo.js';
import { vehiclesRepo } from '../../core/repositories/vehiclesRepo.js';
import { partsRepo } from '../../core/repositories/partsRepo.js';
import { computeServiceTotal } from '../../domain/serviceTotals.js';
import { formatCurrency, formatDistance, formatNumber } from '../../utils/format.js';
import { formatDateTime } from '../../utils/dates.js';
import { loadingState } from '../../common/LoadingState.js';
import { errorState } from '../../common/ErrorState.js';
import { emptyState } from '../../common/EmptyState.js';
import { backHeader, linkButton, card, detailGrid, detailItem, detailBlock, badge, sectionHeader, list, listItem, statCard, } from '../../common/ui.js';
import { userError } from '../../utils/errors.js';

export async function serviceDetailView(container, id) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando detalle…'));
  try {
    const service = await servicesRepo.getById(id);
    if (!service) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Servicio no encontrado', text: `No existe el servicio ${id}.` }));
      return;
    }
    const [vehicle, allParts] = await Promise.all([vehiclesRepo.getById(service.vehicleId), partsRepo.getAll()]);
    const partsById = new Map(allParts.map((p) => [p.id, p]));
    const usedParts = (service.partIds || []).map(pid => partsById.get(pid)).filter(Boolean);
    const total = computeServiceTotal(service, partsById);

    container.replaceChildren();
    container.appendChild(backHeader({
      href: '#services',
      title: `${service.type === 'maintenance' ? 'Mantenimiento' : 'Reparación'} — ${service.category}`,
      subtitle: `${vehicle?.alias || 'Vehículo'} · ${formatDateTime(service.date)}`,
      action: linkButton(`#service/${encodeURIComponent(service.id)}/edit`, 'Editar servicio', { variant: 'primary', size: 'sm' }),
    }));

    const cardEl = card([
      detailGrid([
        detailItem('Estado', badge(service.status === 'pending' ? 'Pendiente' : 'Completado', service.status === 'pending' ? 'pending' : 'completed')),
        detailItem('Odómetro', formatDistance(service.odometer)),
        detailItem('Taller', service.workshop || '—'),
        detailItem('Mano de obra', formatCurrency(service.laborCost)),
      ]),
      service.description ? detailBlock('Descripción', service.description) : null,
      service.notes ? detailBlock('Notas', service.notes) : null,
    ]);
    container.appendChild(cardEl);

    container.appendChild(sectionHeader('Tareas realizadas'));

    if (!service.tasks || service.tasks.length === 0) {
      container.appendChild(emptyState({ icon: '🔧', title: 'Sin tareas', text: 'Este servicio no tiene tareas registradas.' }));
    } else {
      container.appendChild(list(service.tasks.map((t) => listItem({
        title: t.name,
        meta: `${formatCurrency(t.cost)}${t.notes ? ' · ' + t.notes : ''}`,
      }))));
    }

    if (usedParts.length > 0) {
      container.appendChild(sectionHeader('Repuestos utilizados'));
      container.appendChild(list(usedParts.map((p) => listItem({
        title: p.name,
        meta: `${formatNumber(p.quantity)} x ${formatCurrency(p.unitCost)} = ${formatCurrency(p.totalCost)}`,
      }))));
    }

    container.appendChild(statCard('Costo Total del Servicio', formatCurrency(total), { className: 'total-card' }));

  } catch (err) {
    container.replaceChildren();
    container.appendChild(errorState({ title: 'Error al cargar', text: userError(err) }));
  }
  return () => {};
}
