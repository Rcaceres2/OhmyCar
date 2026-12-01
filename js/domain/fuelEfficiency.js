export function computeEfficiency(fuelLogs) {
  const sorted = [...fuelLogs].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id));
  const result = sorted.map((f) => ({ ...f, efficiency: null }));
  
  const lastFullByVehicle = new Map();
  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    if (!current.fullTank) continue;
    
    const key = String(current.vehicleId);
    if (!lastFullByVehicle.has(key)) { lastFullByVehicle.set(key, i); continue; }
    
    const lastIdx = lastFullByVehicle.get(key);
    const segment = sorted
      .slice(lastIdx + 1, i + 1)
      .filter((f) => String(f.vehicleId) === key);
      
    const liters = segment.reduce((a, f) => a + (Number(f.liters) || 0), 0);
    const km = (Number(current.odometer) || 0) - (Number(sorted[lastIdx].odometer) || 0);
    
    if (liters > 0 && km > 0) result[i].efficiency = Number((km / liters).toFixed(2));
    lastFullByVehicle.set(key, i);
  }
  return result;
}
