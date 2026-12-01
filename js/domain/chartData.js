import { computeServiceTotal } from './serviceTotals.js';
import { computeEfficiency } from './fuelEfficiency.js';

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function toMap(partsById) {
  if (partsById instanceof Map) return partsById;
  if (Array.isArray(partsById)) return new Map(partsById.map((p) => [p.id, p]));
  return new Map();
}

function inRange(dateStr, range) {
  if (!dateStr || !range) return false;
  const d = new Date(dateStr);
  return !Number.isNaN(d.getTime()) && d >= range.start && d <= range.end;
}

function monthKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

function round(n) {
  return Number((Number(n) || 0).toFixed(2));
}

export function getMonthlySpendChartData(services, fuelLogs, periodRange, partsById) {
  const map = toMap(partsById);
  const buckets = new Map();

  if (periodRange && periodRange.start && periodRange.end) {
    const cursor = new Date(periodRange.start.getFullYear(), periodRange.start.getMonth(), 1);
    const last = new Date(periodRange.end.getFullYear(), periodRange.end.getMonth(), 1);
    let guard = 0;
    while (cursor <= last && guard < 60) {
      buckets.set(monthKey(cursor), { date: new Date(cursor), maintenance: 0, repair: 0, fuel: 0 });
      cursor.setMonth(cursor.getMonth() + 1);
      guard++;
    }
  }

  (services || []).forEach((s) => {
    if (s.status === 'pending' || !inRange(s.date, periodRange)) return;
    const date = new Date(s.date);
    const bucket = buckets.get(monthKey(date));
    if (!bucket) return;
    const total = computeServiceTotal(s, map);
    if (s.type === 'maintenance') bucket.maintenance += total;
    else if (s.type === 'repair') bucket.repair += total;
  });

  (fuelLogs || []).forEach((f) => {
    if (!inRange(f.date, periodRange)) return;
    const bucket = buckets.get(monthKey(new Date(f.date)));
    if (bucket) bucket.fuel += Number(f.totalCost) || 0;
  });

  const ordered = [...buckets.values()].sort((a, b) => a.date - b.date);
  return {
    labels: ordered.map((b) => `${MONTHS[b.date.getMonth()]} ${String(b.date.getFullYear()).slice(2)}`),
    datasets: {
      maintenance: ordered.map((b) => round(b.maintenance)),
      repair: ordered.map((b) => round(b.repair)),
      fuel: ordered.map((b) => round(b.fuel)),
    },
  };
}

export function getCategoryDistributionChartData(services, parts, allParts = parts) {
  const list = parts || [];
  const partsById = new Map((allParts || []).map((p) => [p.id, p]));
  const linkedPartIds = new Set();
  (services || []).forEach((s) => {
    if (s.status === 'pending') return;
    (s.partIds || []).forEach((id) => linkedPartIds.add(id));
  });

  const totals = new Map();
  const add = (category, amount) => {
    const key = category || 'General';
    totals.set(key, (totals.get(key) || 0) + (Number(amount) || 0));
  };

  (services || []).forEach((s) => {
    if (s.status === 'pending') return;
    add(s.category, computeServiceTotal(s, partsById));
  });

  list.forEach((p) => {
    if (linkedPartIds.has(p.id)) return;
    add(p.category, p.totalCost);
  });

  const entries = [...totals.entries()]
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1]);

  return {
    labels: entries.map(([label]) => label),
    data: entries.map(([, value]) => round(value)),
  };
}

export function getFuelEfficiencyChartData(fuelLogs, vehicleId) {
  const logs = (fuelLogs || []).filter((f) => String(f.vehicleId) === String(vehicleId));
  const withEfficiency = computeEfficiency(logs)
    .filter((f) => f.efficiency != null)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id));

  return {
    labels: withEfficiency.map((f) => {
      const d = new Date(f.date);
      return Number.isNaN(d.getTime()) ? '—' : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    }),
    data: withEfficiency.map((f) => f.efficiency),
  };
}

export function getVehicleComparisonChartData(services, fuelLogs, vehicles, periodRange, partsById) {
  const map = toMap(partsById);
  const totals = new Map((vehicles || []).map((v) => [String(v.id), { alias: v.alias, total: 0 }]));

  (services || []).forEach((s) => {
    if (s.status === 'pending' || !inRange(s.date, periodRange)) return;
    const entry = totals.get(String(s.vehicleId));
    if (entry) entry.total += computeServiceTotal(s, map);
  });

  (fuelLogs || []).forEach((f) => {
    if (!inRange(f.date, periodRange)) return;
    const entry = totals.get(String(f.vehicleId));
    if (entry) entry.total += Number(f.totalCost) || 0;
  });

  const entries = [...totals.values()]
    .filter((v) => v.total > 0)
    .sort((a, b) => b.total - a.total || a.alias.localeCompare(b.alias));

  return {
    labels: entries.map((v) => v.alias),
    data: entries.map((v) => round(v.total)),
  };
}
