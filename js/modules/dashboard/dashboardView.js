import { createDashboardController } from './dashboardController.js';
import { formatCurrency, formatDistance, distanceUnitLabel } from '../../utils/format.js';
import { formatDate, localDateInput } from '../../utils/dates.js';
import { loadingState } from '../../common/LoadingState.js';
import { emptyState } from '../../common/EmptyState.js';
import { errorState } from '../../common/ErrorState.js';
import { ChartCard } from '../../common/ChartCard.js';
import {
  card, filterBar, formGroup, statsGrid, statCard, chartGrid,
  stateMessage, list, listItem, badge,
} from '../../common/ui.js';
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
