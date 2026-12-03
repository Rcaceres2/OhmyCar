function sameVehicle(item, vehicleId) {
  return String(item.vehicleId) === String(vehicleId);
}

export function readingsForVehicle(vehicleId, services, fuelLogs) {
  const readings = [];
  (services || [])
    .filter((s) => sameVehicle(s, vehicleId) && s.status !== 'pending' && s.odometer != null)
    .forEach((s) => readings.push(Number(s.odometer) || 0));
  (fuelLogs || [])
    .filter((f) => sameVehicle(f, vehicleId) && f.odometer != null)
    .forEach((f) => readings.push(Number(f.odometer) || 0));
  return readings.filter((n) => Number.isFinite(n) && n >= 0);
}

export function maxRecordedOdometer(vehicleId, services, fuelLogs) {
  const readings = readingsForVehicle(vehicleId, services, fuelLogs);
  return readings.length ? Math.max(...readings) : 0;
}

export function isOdometerOwner(vehicle, record) {
  return !!vehicle && !!record
    && sameVehicle(record, vehicle.id)
    && Number(vehicle.odometer) === Number(record.odometer);
}

export function odometerForValidation(vehicle, record, services, fuelLogs) {
  if (!vehicle) return 0;
  if (isOdometerOwner(vehicle, record)) {
    return maxRecordedOdometer(vehicle.id, services, fuelLogs);
  }
  return Number(vehicle.odometer) || 0;
}

export function odometerAfterSave({ vehicle, previous, services, fuelLogs, odometer, countOdometer = true }) {
  if (!vehicle) return null;
  const base = isOdometerOwner(vehicle, previous)
    ? maxRecordedOdometer(vehicle.id, services, fuelLogs)
    : Number(vehicle.odometer) || 0;
  const target = Math.max(base, countOdometer ? Number(odometer) || 0 : 0);
  return target === (Number(vehicle.odometer) || 0) ? null : target;
}

export function odometerAfterDelete(vehicle, record, services, fuelLogs) {
  if (!vehicle || !isOdometerOwner(vehicle, record)) return null;
  const target = maxRecordedOdometer(vehicle.id, services, fuelLogs);
  return target === (Number(vehicle.odometer) || 0) ? null : target;
}
