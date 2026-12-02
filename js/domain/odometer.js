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

export function odometerToLower({ vehicle, previousOdometer, services, fuelLogs }) {
  if (!vehicle) return null;
  const current = Number(vehicle.odometer) || 0;
  const previous = Number(previousOdometer) || 0;
  
  if (current !== previous) return null;
  
  const max = maxRecordedOdometer(vehicle.id, services, fuelLogs);
  return max < current ? max : null;
}