import { fuelLogsRepo } from '../../core/repositories/fuelLogsRepo.js';
import { vehiclesRepo } from '../../core/repositories/vehiclesRepo.js';
import { servicesRepo } from '../../core/repositories/servicesRepo.js';
import { computeEfficiency } from '../../domain/fuelEfficiency.js';
import { maxRecordedOdometer } from '../../domain/odometer.js';
import { validateFuelLog } from '../../core/validation/validators.js';
import { formatCurrency, formatDistance, formatEfficiency, formatNumber, toDisplayDistance, toKm, distanceUnitLabel } from '../../utils/format.js';
import { formatDate, localDateTimeInput } from '../../utils/dates.js';
import { prefs } from '../../core/preferences.js';
import { Modal } from '../../common/Modal.js';
import { confirmDialog } from '../../common/ConfirmDialog.js';
import { showToast } from '../../common/Toast.js';
import { loadingState } from '../../common/LoadingState.js';
import { emptyState } from '../../common/EmptyState.js';
import { errorState } from '../../common/ErrorState.js';
import { pageHeader, contentSlot, filterBar as filterBarEl, formGroup, formRow, statsGrid, statCard, list, 
  listItem, actionButton, } from '../../common/ui.js';
import { userError } from '../../utils/errors.js';
import { el } from '../../utils/dom.js';

const field = (labelText, control, opts = {}) => formGroup(labelText, control, { error: true, ...opts });

export async function fuelView(container) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando combustible…'));
  let fuelLogs = [], vehicles = [], services = [];
  let filterVehicle = '';
  let currentModal = null;

  async function reload() {
    try {
      [fuelLogs, vehicles, services] = await Promise.all([
        fuelLogsRepo.getAll(), vehiclesRepo.getAll(), servicesRepo.getAll(),
      ]);
      render();
    } catch (err) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Error', text: userError(err), onRetry: reload }));
    }
  }

  function render() {
    container.replaceChildren();
    const addBtn = actionButton('+ Nueva carga', { variant: 'primary', onClick: () => openForm(null) });
    container.appendChild(pageHeader('Combustible', addBtn));

    const vehicleSel = el('select', { id: 'fuel-vehicle' }, [
      el('option', { value: '', text: 'Todos' }),
      ...vehicles.map((v) => el('option', { value: String(v.id), text: v.alias })),
    ]);
    vehicleSel.value = filterVehicle;
    vehicleSel.addEventListener('change', (e) => { filterVehicle = e.target.value; renderList(); });
    container.appendChild(filterBarEl([
      formGroup('Vehículo', vehicleSel),
    ]));

    container.appendChild(contentSlot({ id: 'fuel-list' }));
    renderList();
  }

  function renderList() {
    const wrap = document.getElementById('fuel-list');
    if (!wrap) return;
    wrap.replaceChildren();
    const filtered = fuelLogs.filter((f) => !filterVehicle || String(f.vehicleId) === String(filterVehicle));
    const withEff = computeEfficiency(filtered);

    const totalLiters = filtered.reduce((a, f) => a + (Number(f.liters) || 0), 0);
    const totalCost = filtered.reduce((a, f) => a + (Number(f.totalCost) || 0), 0);
    const effs = withEff.filter((f) => f.efficiency != null).map((f) => f.efficiency);
    const avgEff = effs.length ? effs.reduce((a, b) => a + b, 0) / effs.length : null;

    wrap.appendChild(statsGrid([
      statCard('Litros', formatNumber(totalLiters)),
      statCard('Costo', formatCurrency(totalCost)),
      statCard('Rendimiento promedio', avgEff == null ? '—' : formatEfficiency(avgEff)),
    ]));

    if (filtered.length === 0) {
      wrap.appendChild(emptyState({ icon: '⛽', title: 'Sin cargas', text: 'Registra tu primera carga de combustible.', actionLabel: 'Nueva carga', onAction: () => openForm(null) }));
      return;
    }
    const sorted = [...withEff].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    wrap.appendChild(list(sorted.map((f) => {
      const v = vehicles.find((x) => x.id === f.vehicleId);
      return listItem({
        title: `${formatDate(f.date)} — ${v ? v.alias : 'Vehículo'}${f.fullTank ? ' ⛽' : ''}`,
        meta: `${formatNumber(f.liters)} L · ${formatCurrency(f.totalCost)} · ${formatDistance(f.odometer)}${f.efficiency != null ? ' · ' + formatEfficiency(f.efficiency) : ' · —'}${f.station ? ' · ' + f.station : ''}`,
        actions: [
          actionButton('Editar', { size: 'sm', onClick: () => openForm(f) }),
          actionButton('Eliminar', { variant: 'danger', size: 'sm', onClick: () => del(f) }),
        ],
      });
    })));
  }

  function openForm(f) {
    const isEdit = !!f;
    const selectable = vehicles.filter((x) => x.active || (f && x.id === f.vehicleId));
    if (selectable.length === 0) {
      showToast(vehicles.length === 0 ? 'Agrega un vehículo primero.' : 'No hay vehículos activos.', 'error');
      return;
    }
    if (currentModal) { currentModal.destroy(); currentModal = null; }
    const modal = new Modal({ title: isEdit ? 'Editar carga' : 'Nueva carga' });
    currentModal = modal;
    modal.open();
    const body = modal.getBody();
    const preferred = selectable.find((x) => String(x.id) === String(prefs.getDefaultVehicle())) || selectable[0];
    const v = f || { vehicleId: preferred.id, date: localDateTimeInput(), odometer: preferred.odometer || 0, liters: 0, pricePerLiter: 0, totalCost: 0, station: '', fullTank: true, notes: '' };

    const vehicleSel = el('select', { name: 'vehicleId' },
      selectable.map((x) => el('option', { value: String(x.id), text: x.alias })));
    vehicleSel.value = String(v.vehicleId);

    const form = el('form', { id: 'fuel-form', noValidate: true }, [
      formRow([
        field('Vehículo', vehicleSel),
        field('Fecha y hora', el('input', { name: 'date', type: 'datetime-local', value: (v.date || '').slice(0, 16) })),
      ]),
      formRow([
        field(`Odómetro (${distanceUnitLabel()})`, el('input', {
          name: 'odometer', type: 'number', min: 0, step: 'any',
          value: Math.round(toDisplayDistance(v.odometer) * 100) / 100,
        })),
        field('Litros', el('input', { name: 'liters', type: 'number', step: '0.01', min: 0, value: v.liters })),
      ]),
      formRow([
        field('Precio por litro', el('input', { name: 'pricePerLiter', type: 'number', step: '0.01', min: 0, value: v.pricePerLiter })),
        formGroup('Costo total', el('input', { name: 'totalCost', type: 'number', step: '0.01', min: 0, value: v.totalCost }), { error: false }),
      ]),
      formRow([
        formGroup('Estación', el('input', { name: 'station', value: v.station || '' }), { error: false }),
        formGroup(null, el('label', {}, [
          el('input', { type: 'checkbox', name: 'fullTank', checked: !!v.fullTank }),
          ' Tanque lleno',
        ])),
      ]),
      field('Notas', el('textarea', { name: 'notes', value: v.notes || '' }), { error: false }),
    ]);
    body.replaceChildren(form);

    form.odometer.dataset.initial = form.odometer.value;
    let vehicleChanged = false;

    form.vehicleId.addEventListener('change', () => {
      const selected = vehicles.find((x) => x.id === Number(form.vehicleId.value));
      if (!selected) return;
      const untouchedOdometer = !isEdit || form.odometer.value === form.odometer.dataset.initial;
      if (untouchedOdometer) {
        form.odometer.value = Math.round(toDisplayDistance(selected.odometer) * 100) / 100;
        form.odometer.dataset.initial = form.odometer.value;
      }
      vehicleChanged = true;
    });

    const recalc = () => {
      const l = Number(form.liters.value) || 0;
      const p = Number(form.pricePerLiter.value) || 0;
      if (!form.totalCost.dataset.touched) form.totalCost.value = (l * p).toFixed(2);
    };
    form.liters.addEventListener('input', recalc);
    form.pricePerLiter.addEventListener('input', recalc);
    form.totalCost.addEventListener('input', () => { form.totalCost.dataset.touched = '1'; });

    const footer = modal.el.querySelector('.modal__footer');
    const cancelBtn = el('button', { class: 'btn btn-secondary', dataset: { cancel: '' }, text: 'Cancelar' });
    const saveBtn = el('button', { class: 'btn btn-primary', dataset: { save: '' }, text: 'Guardar' });
    footer.replaceChildren(cancelBtn, saveBtn);
    cancelBtn.addEventListener('click', () => modal.close());
    saveBtn.addEventListener('click', async () => {
      const rawOdometer = form.odometer.value;
      const unchanged = isEdit && !vehicleChanged && rawOdometer === form.odometer.dataset.initial;
      const data = {
        vehicleId: Number(form.vehicleId.value),
        date: form.date.value,
        odometer: unchanged ? Number(f.odometer) : Math.round(toKm(Number(rawOdometer)) || 0),
        liters: Number(form.liters.value),
        pricePerLiter: Number(form.pricePerLiter.value),
        totalCost: Number(form.totalCost.value) || 0,
        station: form.station.value.trim(),
        fullTank: form.fullTank.checked,
        notes: form.notes.value.trim(),
      };

      const selectedVehicle = vehicles.find((x) => x.id === data.vehicleId);
      const otherFuel = fuelLogs.filter((x) => !f || String(x.id) !== String(f.id));
      const otherMax = selectedVehicle ? maxRecordedOdometer(data.vehicleId, services, otherFuel) : 0;
      const sameVehicle = !!f && !!selectedVehicle && String(f.vehicleId) === String(data.vehicleId);
      const ownsVehicleOdometer = sameVehicle && Number(selectedVehicle.odometer) === Number(f.odometer);
      const currentOdometer = ownsVehicleOdometer
        ? otherMax
        : (selectedVehicle ? Number(selectedVehicle.odometer) || 0 : 0);
      const { valid, errors } = validateFuelLog(data, {
        existing: f,
        currentOdometer,
      });
      if (!valid) {
        form.querySelectorAll('.form-group').forEach(g => { g.classList.remove('has-error'); const e = g.querySelector('.form-error'); if(e) e.textContent = ''; });
        Object.entries(errors).forEach(([k, msg]) => {
          const input = form.querySelector(`[name="${k}"]`);
          if (input) { const g = input.closest('.form-group'); g.classList.add('has-error'); g.querySelector('.form-error').textContent = msg; }
        });
        return;
      }

      try {
        if (isEdit) await fuelLogsRepo.update(f.id, data);
        else await fuelLogsRepo.create(data);
        if (f && !sameVehicle) {
          const oldVehicle = vehicles.find((x) => x.id === f.vehicleId);
          if (oldVehicle && Number(oldVehicle.odometer) === Number(f.odometer)) {
            const oldMax = maxRecordedOdometer(f.vehicleId, services, otherFuel);
            if (oldMax < Number(oldVehicle.odometer)) {
              await vehiclesRepo.update(oldVehicle.id, { odometer: oldMax });
            }
          }
        }
        if (selectedVehicle) {
          const currentVehicleOdometer = Number(selectedVehicle.odometer) || 0;
          const targetOdometer = ownsVehicleOdometer
            ? Math.max(otherMax, data.odometer)
            : (data.odometer > currentVehicleOdometer ? data.odometer : currentVehicleOdometer);
          if (targetOdometer !== currentVehicleOdometer) {
            await vehiclesRepo.update(selectedVehicle.id, { odometer: targetOdometer });
          }
        }
        showToast(isEdit ? 'Carga actualizada' : 'Carga registrada', 'success');
        modal.close(); await reload();
      } catch (err) { showToast(userError(err), 'error'); }
    });
  }

  async function del(f) {
    const ok = await confirmDialog({ title: 'Eliminar carga', message: 'Se eliminará esta carga de combustible.', confirmText: 'Eliminar', danger: true });
    if (!ok) return;
    try {
      await fuelLogsRepo.delete(f.id);
      const vehicle = vehicles.find((x) => x.id === f.vehicleId);
      if (vehicle && Number(vehicle.odometer) === Number(f.odometer)) {
        const remaining = fuelLogs.filter((x) => String(x.id) !== String(f.id));
        const max = maxRecordedOdometer(f.vehicleId, services, remaining);
        if (max < Number(vehicle.odometer)) {
          await vehiclesRepo.update(vehicle.id, { odometer: max });
        }
      }
      showToast('Carga eliminada', 'success');
      await reload();
    } catch (err) { showToast(userError(err), 'error'); }
  }

  await reload();
  return () => {
    if (currentModal) { currentModal.destroy(); currentModal = null; }
  };
}
