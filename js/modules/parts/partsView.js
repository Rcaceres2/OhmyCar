import { partsRepo } from '../../core/repositories/partsRepo.js';
import { servicesRepo } from '../../core/repositories/servicesRepo.js';
import { vehiclesRepo } from '../../core/repositories/vehiclesRepo.js';
import { partsModal } from '../../common/PartFormModal.js';
import { confirmDialog } from '../../common/ConfirmDialog.js';
import { showToast } from '../../common/Toast.js';
import { loadingState } from '../../common/LoadingState.js';
import { emptyState } from '../../common/EmptyState.js';
import { errorState } from '../../common/ErrorState.js';
import { FilterBar } from '../../common/FilterBar.js';
import { pageHeader, list, listItem, badge, actionButton, contentSlot } from '../../common/ui.js';
import { formatCurrency } from '../../utils/format.js';
import { formatDate } from '../../utils/dates.js';
import { userError } from '../../utils/errors.js';
import { el } from '../../utils/dom.js';

const CATEGORIES = ['Repuesto', 'Accesorio', 'Consumible', 'Herramienta'];

export async function partsView(container) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando repuestos…'));
  let parts = [], vehicles = [], services = [];
  const filters = { vehicleId: '', category: '', state: '', q: '' };
  let filterBar = null;
  let currentModal = null;

  async function reload() {
    try {
      [parts, vehicles, services] = await Promise.all([partsRepo.getAll(), vehiclesRepo.getAll(), servicesRepo.getAll()]);
      render();
    } catch (err) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Error', text: userError(err), onRetry: reload }));
    }
  }

  function linkedServiceFor(partId) {
    return services.find((s) => (s.partIds || []).includes(partId));
  }

  function render() {
    container.replaceChildren();
    const addBtn = actionButton('+ Nuevo repuesto', {
      variant: 'primary',
      onClick: () => openPartsModal({ onCreated: () => reload() }),
    });
    container.appendChild(pageHeader('Repuestos', addBtn));

    filterBar = new FilterBar({
      fields: [
        { name: 'vehicleId', label: 'Vehículo', type: 'select', options: vehicles.map((v) => ({ value: v.id, label: v.alias })) },
        { name: 'category', label: 'Categoría', type: 'select', options: CATEGORIES.map((c) => ({ value: c, label: c })) },
        { name: 'state', label: 'Estado', type: 'select', options: [{ value: 'linked', label: 'Asociado' }, { value: 'pending', label: 'Pendiente' }] },
        { name: 'q', label: 'Buscar', type: 'text', placeholder: 'Nombre, marca, N° parte, proveedor' },
      ],
      onChange: (values) => { Object.assign(filters, values); renderList(); },
    });
    filterBar.values = { ...filters };
    container.appendChild(filterBar.render());

    container.appendChild(contentSlot({ id: 'parts-list' }));
    renderList();
  }

  function renderList() {
    const wrap = document.getElementById('parts-list');
    if (!wrap) return;
    wrap.replaceChildren();
    const q = (filters.q || '').toLowerCase();
    const filtered = parts.filter((p) => {
      const linked = linkedServiceFor(p.id);
      if (filters.vehicleId && String(p.vehicleId) !== String(filters.vehicleId)) return false;
      if (filters.category && p.category !== filters.category) return false;
      if (filters.state === 'linked' && !linked) return false;
      if (filters.state === 'pending' && linked) return false;
      if (q && !`${p.name} ${p.brand || ''} ${p.partNumber || ''} ${p.supplier || ''}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    if (filtered.length === 0) {
      wrap.appendChild(emptyState({ icon: '🔩', title: 'Sin repuestos', text: 'No hay repuestos registrados.', actionLabel: 'Nuevo repuesto', onAction: () => openPartsModal({ onCreated: () => reload() }) }));
      return;
    }

    const pendingTotal = filtered.filter((p) => !linkedServiceFor(p.id)).reduce((a, p) => a + (Number(p.totalCost) || 0), 0);
    if (pendingTotal > 0) {
      wrap.appendChild(el('p', {
        class: 'parts-note',
        text: `Repuestos pendientes: ${formatCurrency(pendingTotal)} (no suman al Resumen)`,
      }));
    }

    const items = filtered.map((p) => {
      const linked = linkedServiceFor(p.id);
      return listItem({
        title: [
          p.name, ' ',
          badge(p.category), ' ',
          linked ? badge('Asociado', 'completed') : badge('Pendiente', 'pending'),
        ],
        meta: `${formatDate(p.date)} · x${p.quantity} · ${formatCurrency(p.totalCost)}${p.supplier ? ' · ' + p.supplier : ''}`,
        actions: [
          actionButton('Ver', { size: 'sm', onClick: () => { location.hash = `#part/${p.id}`; } }),
          actionButton('Editar', { size: 'sm', onClick: () => editPart(p) }),
          actionButton('Eliminar', { variant: 'danger', size: 'sm', onClick: () => deletePart(p) }),
        ],
      });
    });
    wrap.appendChild(list(items));
  }

  function openPartsModal(options) {
    if (currentModal) { currentModal.destroy(); currentModal = null; }
    currentModal = partsModal(options);
  }

  function editPart(p) {
    openPartsModal({ existing: p, onCreated: () => reload() });
  }

  async function deletePart(p) {
    const linked = linkedServiceFor(p.id);
    const msg = linked
      ? `"${p.name}" está asociado a un servicio. Al eliminarlo se quitará su ID del servicio.`
      : `Se eliminará "${p.name}".`;
    const ok = await confirmDialog({ title: 'Eliminar repuesto', message: msg, confirmText: 'Eliminar', danger: true });
    if (!ok) return;
    try {
      await partsRepo.delete(p.id);
      showToast('Repuesto eliminado', 'success');
      await reload();
    } catch (err) { showToast(userError(err), 'error'); }
  }

  await reload();
  return () => {
    if (filterBar) filterBar.destroy();
    if (currentModal) { currentModal.destroy(); currentModal = null; }
  };
}
