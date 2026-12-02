export async function partDetailView(container, id) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando repuesto…'));
  try {
    const part = await partsRepo.getById(id);
    if (!part) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Repuesto no encontrado', text: `No existe el repuesto ${id}.` }));
      return;
    }
    const [vehicle, services] = await Promise.all([
      part.vehicleId != null ? vehiclesRepo.getById(part.vehicleId) : Promise.resolve(null),
      servicesRepo.getAll(),
    ]);
    const linkedService = services.find(s => (s.partIds || []).includes(part.id));

    container.replaceChildren();
    container.appendChild(backHeader({
      href: '#parts',
      title: part.name,
      subtitle: `${part.category} · ${formatDate(part.date)}`,
    }));

    container.appendChild(card([
      detailGrid([
        detailItem('Vehiculo', vehicle ? vehicle.alias : 'Sin vehiculo'),
        detailItem('Cantidad', part.quantity),
        detailItem('Costo Total', formatCurrency(part.totalCost)),
        detailItem('Estado', linkedService ? 'Asociado a servicio' : 'Pendiente'),
      ]),
      part.notes ? detailBlock('Notas', part.notes) : null,
    ]));

    if (linkedService) {
      container.appendChild(card([
        listItem({
          plain: true,
          title: 'Asociado a un servicio',
          meta: `${linkedService.type === 'maintenance' ? 'Mantenimiento' : 'Reparación'} · ${formatDate(linkedService.date)}`,
        }),
        linkButton(`#service/${encodeURIComponent(linkedService.id)}`, 'Ver servicio', { className: 'linked-service__action' }),
      ], { className: 'linked-service' }));
    }

  } catch (err) {
    container.replaceChildren();
    container.appendChild(errorState({ title: 'Error', text: userError(err) }));
  }
  return () => {};
}
