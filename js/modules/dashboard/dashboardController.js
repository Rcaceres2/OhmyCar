const DEFAULT_FILTERS = { mode: 'month', vehicleId: 'all' };

export class DashboardController {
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
