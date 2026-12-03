import { getAll, openDB } from './db.js';
import { getAllPrefs, applyPrefsFromBackup } from './storage.js';

export async function exportBackup() {
  const [vehicles, services, parts, fuelLogs] = await Promise.all([
    getAll('vehicles'), getAll('services'), getAll('parts'), getAll('fuelLogs')
  ]);

  return {
    schemaVersion: 1,
    app: 'vehicle-maintenance',
    exportedAt: new Date().toISOString().slice(0, 16),
    preferences: getAllPrefs(),
    data: { vehicles, services, parts, fuelLogs }
  };
}
export function validateBackup(backup) {
  if (!backup || backup.schemaVersion !== 1 || backup.app !== 'vehicle-maintenance' || !backup.data) {
    throw new Error('Este archivo no es un respaldo de OhMyCar o fue creado con una versión incompatible.');
  }

  const { vehicles = [], services = [], parts = [], fuelLogs = [] } = backup.data;

  const sections = {
    vehicles: 'vehículos',
    services: 'servicios',
    parts: 'repuestos',
    fuelLogs: 'cargas de combustible',
  };
  for (const [name, value] of Object.entries({ vehicles, services, parts, fuelLogs })) {
    if (!Array.isArray(value)) {
      throw new Error(`El respaldo está dañado: la sección de ${sections[name]} no tiene el formato esperado.`);
    }
  }

  const vehicleIds = new Set(vehicles.map(v => v.id));
  const partIds = new Set(parts.map(p => p.id));

  for (const p of parts) {
    if (p.vehicleId != null && !vehicleIds.has(p.vehicleId)) {
      throw new Error('El respaldo está incompleto: hay repuestos asociados a un vehículo que no está incluido.');
    }
  }

  for (const s of services) {
    if (!vehicleIds.has(s.vehicleId)) {
      throw new Error('El respaldo está incompleto: hay servicios asociados a un vehículo que no está incluido.');
    }
    if (s.partIds) {
      for (const pid of s.partIds) {
        if (!partIds.has(pid)) {
          throw new Error('El respaldo está incompleto: hay servicios que usan un repuesto que no está incluido.');
        }
      }
    }
  }

  for (const f of fuelLogs) {
    if (!vehicleIds.has(f.vehicleId)) {
      throw new Error('El respaldo está incompleto: hay cargas de combustible asociadas a un vehículo que no está incluido.');
    }
  }

  return {
    counts: {
      vehicles: vehicles.length,
      services: services.length,
      parts: parts.length,
      fuelLogs: fuelLogs.length
    }
  };
}

/**
 * @param {string} jsonString
 * @param {boolean} applyPreferences
 */
export async function importBackup(jsonString, applyPreferences = false) {
  let backup;
  try {
    backup = JSON.parse(jsonString);
  } catch (e) {
    throw new Error('El archivo seleccionado no es un respaldo válido de OhMyCar.');
  }

  validateBackup(backup);

  const { vehicles = [], services = [], parts = [], fuelLogs = [] } = backup.data;

  const db = await openDB();
  const stores = ['vehicles', 'parts', 'services', 'fuelLogs'];
  const transaction = db.transaction(stores, 'readwrite');

  return new Promise((resolve, reject) => {
    try {
      stores.forEach(storeName => {
        const store = transaction.objectStore(storeName);
        store.clear();
        
        let items = [];
        if (storeName === 'vehicles') items = vehicles;
        if (storeName === 'parts') items = parts;
        if (storeName === 'services') items = services;
        if (storeName === 'fuelLogs') items = fuelLogs;
        
        items.forEach(item => store.put(item));
      });
    } catch (err) {
      transaction.abort();
      return reject(new Error('Error al procesar los datos del respaldo.'));
    }

    transaction.oncomplete = () => {
      if (applyPreferences && backup.preferences) {
        applyPrefsFromBackup(backup.preferences);
      }
      resolve();
    };
    
    transaction.onerror = () => reject(new Error('No se pudo importar el respaldo. Inténtalo de nuevo.'));
    transaction.onabort = () => reject(new Error('No se pudo importar el respaldo: los datos no son válidos.'));
  });
}