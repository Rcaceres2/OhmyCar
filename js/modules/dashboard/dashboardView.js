import { createDashboardController } from './dashboardController.js';
import { formatCurrency, formatDistance, distanceUnitLabel } from '../../utils/format.js';
import { formatDate, localDateInput } from '../../utils/dates.js';
import { loadingState } from '../../common/LoadingState.js';
import { emptyState } from '../../common/EmptyState.js';
import { errorState } from '../../common/ErrorState.js';
import { ChartCard } from '../../common/ChartCard.js';
import { card, filterBar, formGroup, statsGrid, statCard, chartGrid, stateMessage, list, listItem, badge, } from '../../common/ui.js';
import { userError } from '../../utils/errors.js';
import { el } from '../../utils/dom.js';

export async function dashboardView(container) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando resumen…'));
  const controller = createDashboardController();
  const charts = [];
  let vehicles = [];

  async function render() {
    charts.forEach((c) => c.destroy());
    charts.length = 0;
    container.replaceChildren();

    try {
      const state = await controller.load();
      vehicles = state.vehicles || [];

      if (state.empty) {
        container.appendChild(emptyState({
          icon: '🚗', title: 'Aún no hay vehículos', text: 'Agrega tu primer vehículo para empezar.',
          actionLabel: 'Agregar vehículo', onAction: () => { location.hash = '#vehicles'; },
        }));
        return;
      }

      container.appendChild(buildFilters(controller.getFilters()));
      container.appendChild(buildStats(state.data));
      container.appendChild(buildChartsSection(state.charts));
      container.appendChild(buildRecent(state.recent));
    } catch (err) {
      container.appendChild(errorState({ title: 'No se pudo cargar el resumen', text: userError(err), onRetry: render }));
    }
  }

  function buildFilters(filters) {
    const modeSel = el('select', { dataset: { filter: 'mode' } }, [
      el('option', { value: 'month', text: 'Mes actual' }),
      el('option', { value: 'quarter', text: 'Trimestre' }),
      el('option', { value: 'year', text: 'Año' }),
      el('option', { value: 'custom', text: 'Personalizado' }),
    ]);
    const vehSel = el('select', { dataset: { filter: 'vehicleId' } }, [
      el('option', { value: 'all', text: 'Todos' }),
      ...vehicles.map((v) => el('option', { value: String(v.id), text: v.alias })),
    ]);
    const fromInp = el('input', { type: 'date', dataset: { filter: 'from' } });
    const toInp = el('input', { type: 'date', dataset: { filter: 'to' } });
    const fromGroup = formGroup('Desde', fromInp, { dataset: { custom: '' }, hidden: true });
    const toGroup = formGroup('Hasta', toInp, { dataset: { custom: '' }, hidden: true });

    const bar = card([
      filterBar([
        formGroup('Período', modeSel),
        fromGroup,
        toGroup,
        formGroup('Vehículo', vehSel),
      ], { flush: true }),
    ], { className: 'card--spaced' });

    modeSel.value = filters.mode || 'month';
    vehSel.value = filters.vehicleId || 'all';
    if (filters.customFrom) fromInp.value = filters.customFrom;
    if (filters.customTo) toInp.value = filters.customTo;
    if (modeSel.value === 'custom') {
      const now = new Date();
      if (!fromInp.value) fromInp.value = localDateInput(new Date(now.getFullYear(), now.getMonth(), 1));
      if (!toInp.value) toInp.value = localDateInput(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    }

    const customGroups = [fromGroup, toGroup];
    const toggleCustom = () => { customGroups.forEach((g) => { g.hidden = modeSel.value !== 'custom'; }); };
    toggleCustom();

    const persist = () => {
      controller.setFilters({
        mode: modeSel.value,
        vehicleId: vehSel.value,
        customFrom: fromInp.value,
        customTo: toInp.value,
      });
      render();
    };

    modeSel.addEventListener('change', () => {
      toggleCustom();
      if (modeSel.value === 'custom') {
        const now = new Date();
        if (!fromInp.value) fromInp.value = localDateInput(new Date(now.getFullYear(), now.getMonth(), 1));
        if (!toInp.value) toInp.value = localDateInput(new Date(now.getFullYear(), now.getMonth() + 1, 0));
      }
      persist();
    });
    vehSel.addEventListener('change', persist);
    fromInp.addEventListener('change', persist);
    toInp.addEventListener('change', persist);
    return bar;
  }

  function buildStats(data) {
    const stats = [
      { label: 'Gasto total', value: formatCurrency(data.totalSpent) },
      { label: 'Mantenimiento', value: formatCurrency(data.totalMaintenance) },
      { label: 'Reparación', value: formatCurrency(data.totalRepair) },
      { label: 'Combustible', value: formatCurrency(data.totalFuel) },
      { label: 'Distancia recorrida', value: data.kmDriven != null ? formatDistance(data.kmDriven) : '—' },
      { label: `Costo por ${distanceUnitLabel()}`, value: data.costPerKm != null ? formatCurrency(data.costPerKm) : '—' },
      { label: 'Repuestos pendientes', value: formatCurrency(data.pendingPartsTotal) },
      { label: 'Vehículo con mayor gasto', value: data.topVehicle ? data.topVehicle.alias : '—' },
    ];
    return statsGrid(stats.map((s) => statCard(s.label, s.value)));
  }

  function buildChartsSection(chartsData) {
    const wrap = chartGrid();

    const c1 = new ChartCard({ id: 'G-01', title: 'Gasto mensual por tipo' });
    wrap.appendChild(c1.render());
    const monthly = chartsData.monthly;
    if (monthly.datasets.maintenance.every(v => v === 0) && monthly.datasets.repair.every(v => v === 0) && monthly.datasets.fuel.every(v => v === 0)) {
      showEmpty(c1);
    } else {
      c1.draw({ type: 'bar', data: { labels: monthly.labels, datasets: [
        { label: 'Mantenimiento', data: monthly.datasets.maintenance, backgroundColor: '#2563eb' },
        { label: 'Reparación', data: monthly.datasets.repair, backgroundColor: '#dc2626' },
        { label: 'Combustible', data: monthly.datasets.fuel, backgroundColor: '#d97706' },
      ] }, options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true }, y: { stacked: true } } } });
    }
    charts.push(c1);

    const c2 = new ChartCard({ id: 'G-02', title: 'Distribución por categoría' });
    wrap.appendChild(c2.render());
    const category = chartsData.category;
    if (!category.data.some(v => v > 0)) showEmpty(c2);
    else c2.draw({ type: 'doughnut', data: { labels: category.labels, datasets: [{ data: category.data, backgroundColor: ['#2563eb', '#dc2626', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#be185d', '#65a30d'] }] }, options: { responsive: true, maintainAspectRatio: false } });
    charts.push(c2);

    const c3 = new ChartCard({ id: 'G-03', title: 'Rendimiento de combustible' });
    wrap.appendChild(c3.render());
    const efficiency = chartsData.efficiency;
    if (efficiency.data.length === 0) {
      showEmpty(c3);
    } else {
      c3.draw({ type: 'line', data: { labels: efficiency.labels, datasets: [{ label: `${distanceUnitLabel()}/l`, data: efficiency.data, borderColor: '#d97706', backgroundColor: 'rgba(217,119,6,0.15)', tension: 0.25, fill: true }] }, options: { responsive: true, maintainAspectRatio: false } });
    }
    charts.push(c3);

    const c4 = new ChartCard({ id: 'G-04', title: 'Comparativa entre vehículos' });
    wrap.appendChild(c4.render());
    const comparison = chartsData.comparison;
    if (comparison.data.length === 0) {
      showEmpty(c4);
    } else {
      c4.draw({
        type: 'bar',
        data: {
          labels: comparison.labels,
          datasets: [{
            label: 'Gasto del período',
            data: comparison.data,
            backgroundColor: '#2563eb',
          }],
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
        },
      });
    }
    charts.push(c4);

    return wrap;
  }

  function showEmpty(chartCard) {
    const wrap = chartCard.el.querySelector('.chart-card__canvas-wrap');
    wrap.replaceChildren(stateMessage('Sin datos en el período'));
  }

  function buildRecent(recent) {
    const wrap = card([el('h3', { text: 'Últimos registros' })]);

    if (recent.length === 0) {
      wrap.appendChild(emptyState({ icon: '📋', title: 'Sin registros', text: 'No hay actividad en el período.' }));
      return wrap;
    }

    wrap.appendChild(list(recent.map((r) => listItem({
      title: [
        badge(r.kind === 'service' ? 'Servicio' : 'Combustible', r.kind),
        ' ',
        r.kind === 'service' && r.status === 'pending' ? badge('Pendiente', 'pending') : null,
        r.kind === 'service' && r.status === 'pending' ? ' ' : null,
        `${r.label} — ${r.vehicleAlias}`,
      ],
      meta: `${formatDate(r.date)} · ${r.odometer != null ? formatDistance(r.odometer) : '—'} · ${formatCurrency(r.cost)}`,
    }))));
    return wrap;
  }

  await render();
  return () => { charts.forEach((c) => c.destroy()); };
}
