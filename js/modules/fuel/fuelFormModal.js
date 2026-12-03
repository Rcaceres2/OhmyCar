import { fuelLogsRepo } from '../../core/repositories/fuelLogsRepo.js';
import { vehiclesRepo } from '../../core/repositories/vehiclesRepo.js';
import { odometerForValidation, odometerAfterSave, odometerAfterDelete } from '../../domain/odometer.js';
import { validateFuelLog } from '../../core/validation/validators.js';
import { toDisplayDistance, toKm, distanceUnitLabel } from '../../utils/format.js';
import { localDateTimeInput } from '../../utils/dates.js';
import { prefs } from '../../core/preferences.js';
import { Modal } from '../../common/Modal.js';
import { showToast } from '../../common/Toast.js';
import { formGroup, formRow } from '../../common/ui.js';
import { field, showErrors } from '../../common/form.js';
import { userError } from '../../utils/errors.js';
import { el } from '../../utils/dom.js';

export function fuelFormModal({ existing = null, vehicles = [], fuelLogs = [], services = [], onSaved } = {}) {
  const f = existing;
  const isEdit = !!f;
  const selectable = vehicles.filter((x) => x.active || (f && x.id === f.vehicleId));
  if (selectable.length === 0) {
    showToast(vehicles.length === 0 ? 'Agrega un vehículo primero.' : 'No hay vehículos activos.', 'error');
    return null;
  }

  const modal = new Modal({ title: isEdit ? 'Editar carga' : 'Nueva carga' });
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
    const sameVehicle = !!f && !!selectedVehicle && String(f.vehicleId) === String(data.vehicleId);
    const currentOdometer = odometerForValidation(selectedVehicle, f, services, otherFuel);
    const { valid, errors } = validateFuelLog(data, {
      existing: f,
      currentOdometer,
    });
    if (!valid) {
      showErrors(form, errors);
      return;
    }

    try {
      if (isEdit) await fuelLogsRepo.update(f.id, data);
      else await fuelLogsRepo.create(data);
      if (f && !sameVehicle) {
        const oldVehicle = vehicles.find((x) => x.id === f.vehicleId);
        const target = odometerAfterDelete(oldVehicle, f, services, otherFuel);
        if (target !== null) await vehiclesRepo.update(oldVehicle.id, { odometer: target });
      }
      if (selectedVehicle) {
        const target = odometerAfterSave({
          vehicle: selectedVehicle, previous: f, services, fuelLogs: otherFuel,
          odometer: data.odometer,
        });
        if (target !== null) await vehiclesRepo.update(selectedVehicle.id, { odometer: target });
      }
      showToast(isEdit ? 'Carga actualizada' : 'Carga registrada', 'success');
      modal.close();
      await onSaved?.();
    } catch (err) { showToast(userError(err), 'error'); }
  });

  return modal;
}
