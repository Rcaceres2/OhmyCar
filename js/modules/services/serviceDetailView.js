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
