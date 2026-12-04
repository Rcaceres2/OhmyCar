import { vehiclesRepo } from '../../core/repositories/vehiclesRepo.js';
import { vehicleFormModal } from './vehicleFormModal.js';
import { VEHICLE_TYPES, FUEL_TYPES } from '../../domain/vehicleModel.js';
import { prefs } from '../../core/preferences.js';
import { formatDistance } from '../../utils/format.js';
import { confirmDialog } from '../../common/ConfirmDialog.js';
import { showToast } from '../../common/Toast.js';
import { loadingState } from '../../common/LoadingState.js';
import { emptyState } from '../../common/EmptyState.js';
import { errorState } from '../../common/ErrorState.js';
import { FilterBar } from '../../common/FilterBar.js';
import { pageHeader, cardGrid, vehicleCard, actionButton, contentSlot } from '../../common/ui.js';
import { userError } from '../../utils/errors.js';
import { vehicleImageFor } from '../../data/vehicleImages.js';

export async function vehicleView(container, param) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando vehículos…'));
  let vehicles = [];
  let filterBar = null;
  let currentModal = null;
  const filters = { type: '', fuelType: '', active: '', q: '' };

  async function reload() {
    try {
      vehicles = await vehiclesRepo.getAll();
      render();
    } catch (err) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Error', text: userError(err), onRetry: reload }));
    }
  }

  function render() {
    container.replaceChildren();
    const addBtn = actionButton('+ Agregar vehículo', {
      variant: 'primary',
      onClick: () => openVehicleForm(null),
    });
    container.appendChild(pageHeader('Vehículos', addBtn));

    filterBar = new FilterBar({
      fields: [
        { name: 'type', label: 'Tipo', type: 'select', options: VEHICLE_TYPES.map((t) => ({ value: t, label: t })) },
        { name: 'fuelType', label: 'Combustible', type: 'select', options: FUEL_TYPES.map((t) => ({ value: t, label: t })) },
        { name: 'active', label: 'Estado', type: 'select', options: [{ value: 'true', label: 'Activos' }, { value: 'false', label: 'Archivados' }] },
        { name: 'q', label: 'Buscar', type: 'text', placeholder: 'Alias, marca, modelo o placa' },
      ],
      onChange: (values) => { Object.assign(filters, values); renderList(); },
    });
    filterBar.values = { ...filters };
    container.appendChild(filterBar.render());

    container.appendChild(contentSlot({ id: 'vehicles-list' }));
    renderList();
  }

  function renderList() {
    const wrap = document.getElementById('vehicles-list');
    if (!wrap) return;
    wrap.replaceChildren();
    const q = (filters.q || '').toLowerCase();
    const filtered = vehicles.filter((v) => {
      if (filters.type && v.type !== filters.type) return false;
      if (filters.fuelType && v.fuelType !== filters.fuelType) return false;
      if (filters.active === 'true' && !v.active) return false;
      if (filters.active === 'false' && v.active) return false;
      if (q && !`${v.alias} ${v.brand} ${v.model} ${v.plate || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (filtered.length === 0) {
      wrap.appendChild(emptyState({ icon: '🚗', title: 'Sin vehículos', text: 'No hay vehículos que coincidan con los filtros.', actionLabel: 'Agregar vehículo', onAction: () => openVehicleForm(null) }));
      return;
    }

    const grid = cardGrid(filtered.map((v) => vehicleCard({
      image: vehicleImageFor(v),
      alt: `${v.brand} ${v.model}`,
      title: v.alias,
      archived: !v.active,
      brand: v.brand,
      model: v.model,
      year: v.year,
      type: v.type,
      fuelType: v.fuelType,
      odometer: formatDistance(v.odometer),
      actions: [
        actionButton('Ver', { size: 'sm', onClick: () => { location.hash = `#vehicle/${v.id}`; } }),
        actionButton('Editar', { size: 'sm', onClick: () => openVehicleForm(v) }),
        actionButton(v.active ? 'Archivar' : 'Reactivar', { size: 'sm', onClick: () => toggleArchive(v) }),
        actionButton('Eliminar', { variant: 'danger', size: 'sm', onClick: () => deleteVehicle(v) }),
      ],
    })));
    wrap.appendChild(grid);
  }

  async function toggleArchive(v) {
    try {
      await vehiclesRepo.archive(v.id, !v.active);
      if (v.active && String(prefs.getDefaultVehicle()) === String(v.id)) {
        prefs.setDefaultVehicle(null);
      }
      showToast(v.active ? 'Vehículo archivado' : 'Vehículo reactivado', 'success');
      await reload();
    } catch (err) { showToast(userError(err), 'error'); }
  }

  async function deleteVehicle(v) {
    const ok = await confirmDialog({
      title: 'Eliminar vehículo',
      message: `Se eliminará "${v.alias}" junto con todos sus servicios, repuestos y cargas. Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar', danger: true,
    });
    if (!ok) return;
    try {
      await vehiclesRepo.deleteCascade(v.id);
      if (String(prefs.getDefaultVehicle()) === String(v.id)) {
        prefs.setDefaultVehicle(null);
      }
      showToast('Vehículo eliminado', 'success');
      await reload();
    } catch (err) { showToast(userError(err), 'error'); }
  }

  function openVehicleForm(vehicle) {
    if (currentModal) currentModal.destroy();
    currentModal = vehicleFormModal({ existing: vehicle, vehicles, onSaved: reload });
  }

  await reload();
  if (param === 'new') openVehicleForm(null);
  return () => {
    if (filterBar) filterBar.destroy();
    if (currentModal) { currentModal.destroy(); currentModal = null; }
  };
}
