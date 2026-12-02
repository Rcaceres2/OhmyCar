import { computeServiceTotal } from './serviceTotals.js';
import { roundMoney } from './money.js';

export function calculateDashboardData({ vehicles, services, parts, fuelLogs }, periodRange, selectedVehicleId = 'all') {
  const filterByVehicle = (item) => {
    if (selectedVehicleId === 'all') return true;
    return Number(item.vehicleId) === Number(selectedVehicleId);
  };

  const validServices = services.filter(s => filterByVehicle(s) && s.status === 'completed');
  const validFuel = fuelLogs.filter(f => filterByVehicle(f));

  const inPeriod = (item) => {
    const d = new Date(item.date);
    return d >= periodRange.start && d <= periodRange.end;
  };

  const periodServices = validServices.filter(inPeriod);
  const periodFuel = validFuel.filter(inPeriod);

  const partsById = new Map(parts.map(p => [p.id, p]));
  
  const totalMaintenance = periodServices
    .filter(s => s.type === 'maintenance')
    .reduce((acc, s) => acc + computeServiceTotal(s, partsById), 0);

  const totalRepair = periodServices
    .filter(s => s.type === 'repair')
    .reduce((acc, s) => acc + computeServiceTotal(s, partsById), 0);

  const totalFuel = periodFuel.reduce((acc, f) => acc + (Number(f.totalCost) || 0), 0);
  
  const totalSpent = roundMoney(totalMaintenance + totalRepair + totalFuel);

  const allReadings = [
    ...services.filter(filterByVehicle).filter(s => s.status === 'completed').map(s => ({ date: new Date(s.date), odo: Number(s.odometer) })),
    ...fuelLogs.filter(filterByVehicle).map(f => ({ date: new Date(f.date), odo: Number(f.odometer) }))
  ].filter(r => r.odo > 0).sort((a, b) => a.date - b.date);

  const readingsInPeriod = allReadings.filter(r => r.date >= periodRange.start && r.date <= periodRange.end);
  const readingsBefore = allReadings.filter(r => r.date < periodRange.start);

  let kmDriven = null;
  if (readingsInPeriod.length > 0 && readingsBefore.length > 0) {
    const lastInPeriod = readingsInPeriod[readingsInPeriod.length - 1].odo;
    const lastBefore = readingsBefore[readingsBefore.length - 1].odo;
    const diff = lastInPeriod - lastBefore;
    if (diff > 0) kmDriven = diff; 
  }

  const costPerKm = (kmDriven && kmDriven > 0) ? roundMoney(totalSpent / kmDriven) : null;

  const pendingParts = parts.filter(p => {
    if (!filterByVehicle(p)) return false;
    const hasService = services.some(s => (s.partIds || []).includes(p.id));
    return !hasService;
  });
  const pendingPartsTotal = roundMoney(pendingParts.reduce((acc, p) => acc + (Number(p.totalCost) || 0), 0));

  const vehicleSpends = {};
  vehicles.forEach(v => { vehicleSpends[v.id] = { alias: v.alias, total: 0 }; });
  
  periodServices.forEach(s => {
    if (vehicleSpends[s.vehicleId]) vehicleSpends[s.vehicleId].total += computeServiceTotal(s, partsById);
  });
  
  periodFuel.forEach(f => {
    if (vehicleSpends[f.vehicleId]) vehicleSpends[f.vehicleId].total += (Number(f.totalCost) || 0);
  });

  const topVehicle = Object.values(vehicleSpends)
    .filter(v => v.total > 0)
    .sort((a, b) => b.total - a.total || a.alias.localeCompare(b.alias))[0] || null;

  return {
    totalSpent,
    totalMaintenance,
    totalRepair,
    totalFuel,
    kmDriven,
    costPerKm,
    pendingPartsTotal,
    topVehicle,
    periodServices,
    periodFuel
  };
}