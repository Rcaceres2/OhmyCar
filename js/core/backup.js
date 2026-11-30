import { getAll, importRawData, clearAll } from './db.js';

export async function exportBackup() {
  const [vehicles, services, parts, fuelLogs] = await Promise.all([
    getAll('vehicles'), getAll('services'), getAll('parts'), getAll('fuelLogs')
  ]);

  return {
    schemaVersion: 1,
    app: 'vehicle-maintenance',
    exportedAt: new Date().toISOString().slice(0, 16),
    preferences: JSON.parse(localStorage.getItem('vm.preferences') || '{}'),
    data: { vehicles, services, parts, fuelLogs }
  };
}

export async function importBackup(jsonString, applyPreferences = false) {
  let backup;
  try {
    backup = JSON.parse(jsonString);
  } catch (e) {
    throw new Error('El archivo no es un JSON válido.');
  }

  if (backup.schemaVersion !== 1 || backup.app !== 'vehicle-maintenance') {
    throw new Error('Versión de esquema desconocida o archivo no pertenece a Ohmycar.');
  }

  const vehicleIds = new Set(backup.data.vehicles.map(v => v.id));
  const partIds = new Set(backup.data.parts.map(p => p.id));

  for (const s of backup.data.services) {
    if (!vehicleIds.has(s.vehicleId)) throw new Error(`Servicio ${s.id} apunta a vehículo inexistente.`);
    if (s.partIds) {
      for (const pid of s.partIds) {
        if (!partIds.has(pid)) throw new Error(`Servicio ${s.id} apunta a repuesto inexistente.`);
      }
    }
  }

  await importRawData('vehicles', backup.data.vehicles);
  await importRawData('parts', backup.data.parts);
  await importRawData('services', backup.data.services);
  await importRawData('fuelLogs', backup.data.fuelLogs);

  if (applyPreferences && backup.preferences) {
    localStorage.setItem('vm.preferences', JSON.stringify(backup.preferences));
  }
}