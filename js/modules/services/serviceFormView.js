const CATEGORIES = ['Motor', 'Frenos', 'Neumáticos', 'Fluidos', 'Eléctrico', 'Suspensión', 'Transmisión', 'General'];

const field = (labelText, control, opts = {}) => formGroup(labelText, control, { error: true, ...opts });

export async function serviceFormView(container, id) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando servicio…'));
  const isEdit = !!id && id !== 'new';

  try {
    const [vehicles, parts, services, fuelLogs] = await Promise.all([
      vehiclesRepo.getAll(), partsRepo.getAll(), servicesRepo.getAll(), fuelLogsRepo.getAll()
    ]);
    const partsById = new Map(parts.map((p) => [p.id, p]));
    const linkedPartIds = new Set(
      services
        .filter((s) => !isEdit || String(s.id) !== String(id))
        .flatMap((s) => s.partIds || [])
    );

    let service = isEdit ? await servicesRepo.getById(id) : null;
    if (isEdit && !service) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Servicio no encontrado', text: `No existe el servicio ${id}.` }));
      return;
    }

    const activeVehicles = vehicles.filter((v) => v.active || (service && v.id === service.vehicleId));
    if (!isEdit && activeVehicles.length === 0) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Sin vehículos activos', text: 'Reactiva o crea un vehículo para registrar un servicio.', linkTo: '#vehicles', linkLabel: 'Ir a Vehículos' }));
      return;
    }
