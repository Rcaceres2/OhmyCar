import { vehiclesRepo } from '../../core/repositories/vehiclesRepo.js';
import { servicesRepo } from '../../core/repositories/servicesRepo.js';
import { partsRepo } from '../../core/repositories/partsRepo.js';
import { fuelLogsRepo } from '../../core/repositories/fuelLogsRepo.js';
import { calculateDashboardData } from '../../domain/dashboard.js';
import { getPeriodRange } from '../../domain/period.js';
import { getMonthlySpendChartData, getCategoryDistributionChartData, getFuelEfficiencyChartData, getVehicleComparisonChartData,
} from '../../domain/chartData.js';
import { computeServiceTotal } from '../../domain/serviceTotals.js';
import { prefs } from '../../core/preferences.js';

const DEFAULT_FILTERS = { mode: 'month', vehicleId: 'all' };

class DashboardController {
  constructor() {
    this.filters = prefs.getDashboardFilters() || { ...DEFAULT_FILTERS };
  }

  getFilters() {
    return this.filters;
  }

  setFilters(filters) {
    this.filters = { ...filters };
    prefs.setDashboardFilters(this.filters);
  }

  async load() {
    const [vehicles, services, parts, fuelLogs] = await Promise.all([
      vehiclesRepo.getAll(),
      servicesRepo.getAll(),
      partsRepo.getAll(),
      fuelLogsRepo.getAll(),
    ]);

    if (this.filters.vehicleId && this.filters.vehicleId !== 'all'
      && !vehicles.some((v) => String(v.id) === String(this.filters.vehicleId))) {
      this.setFilters({ ...this.filters, vehicleId: 'all' });
    }

    if (vehicles.length === 0) {
      return { empty: true, filters: this.filters, vehicles };
    }

    const periodRange = getPeriodRange(this.filters.mode, {
      customStart: this.filters.customFrom,
      customEnd: this.filters.customTo,
    });

    const data = calculateDashboardData(
      { vehicles, services, parts, fuelLogs },
      periodRange,
      this.filters.vehicleId
    );

    return {
      empty: false,
      filters: this.filters,
      vehicles,
      data,
      charts: this.buildCharts({ vehicles, services, parts, fuelLogs, periodRange }),
      recent: this.buildRecent(data.periodServices, data.periodFuel, vehicles, parts),
    };
  }

  buildCharts({ vehicles, services, parts, fuelLogs, periodRange }) {
    const matchesVehicle = (item) => this.filters.vehicleId === 'all'
      || String(item.vehicleId) === String(this.filters.vehicleId);
    const chartServices = services.filter(matchesVehicle);
    const chartFuelLogs = fuelLogs.filter(matchesVehicle);

    const chartParts = this.filters.vehicleId === 'all' ? parts : parts.filter(matchesVehicle);

    const monthly = getMonthlySpendChartData(chartServices, chartFuelLogs, periodRange, parts);
    const category = getCategoryDistributionChartData(chartServices, chartParts, parts);

    const vehicleId = this.filters.vehicleId === 'all' ? null : Number(this.filters.vehicleId);
    const efficiency = vehicleId
      ? getFuelEfficiencyChartData(chartFuelLogs, vehicleId)
      : { labels: [], data: [] };

    const comparison = getVehicleComparisonChartData(
      chartServices, chartFuelLogs, vehicles, periodRange, parts
    );

    return { monthly, category, efficiency, comparison };
  }

  buildRecent(services, fuel, vehicles, parts) {
    const partsById = new Map((parts || []).map((p) => [p.id, p]));

    return [
      ...services.map((s) => ({
        kind: 'service',
        id: s.id,
        date: s.date,
        vehicleId: s.vehicleId,
        odometer: s.odometer,
        status: s.status,
        label: s.type === 'maintenance' ? 'Mantenimiento' : 'Reparación',
        cost: computeServiceTotal(s, partsById),
      })),
      ...fuel.map((f) => ({
        kind: 'fuel',
        id: f.id,
        date: f.date,
        vehicleId: f.vehicleId,
        odometer: f.odometer,
        status: 'completed',
        label: 'Combustible',
        cost: Number(f.totalCost) || 0,
      })),
    ]
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
      .slice(0, 5)
      .map((record) => {
        const vehicle = vehicles.find((v) => v.id === record.vehicleId);
        return { ...record, vehicleAlias: vehicle ? vehicle.alias : 'Vehículo' };
      });
  }
}

export function createDashboardController() {
  return new DashboardController();
}
