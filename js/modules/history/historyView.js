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
