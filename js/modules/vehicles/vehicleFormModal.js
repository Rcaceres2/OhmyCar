import { vehiclesRepo } from '../../core/repositories/vehiclesRepo.js';
import { VEHICLE_TYPES, FUEL_TYPES } from '../../domain/vehicleModel.js';
import { VEHICLE_CATALOG, modelsForBrand } from '../../data/catalog.js';
import { modelImageFor } from '../../data/vehicleImages.js';
import { checkVehicle as validateVehicle } from '../../core/validation/validators.js';
import { toDisplayDistance, toKm, distanceUnitLabel } from '../../utils/format.js';
import { Modal } from '../../common/Modal.js';
import { showToast } from '../../common/Toast.js';
import { formGroup, formRow } from '../../common/ui.js';
import { field, showErrors } from '../../common/form.js';
import { userError } from '../../utils/errors.js';
import { el } from '../../utils/dom.js';

export function vehicleFormModal({ existing = null, vehicles = [], onSaved } = {}) {
  const vehicle = existing;
  const isEdit = !!vehicle;
  const modal = new Modal({ title: isEdit ? 'Editar vehículo' : 'Nuevo vehículo' });
  modal.open();
  const body = modal.getBody();
  const v = vehicle || { alias: '', brand: '', model: '', year: new Date().getFullYear(), plate: '', type: 'Sedán', fuelType: 'Gasolina', odometer: 0, notes: '', active: true };

  const brandSel = el('select', { name: 'brand' }, [
    el('option', { value: '', text: 'Selecciona una marca' }),
    ...VEHICLE_CATALOG.map((item) => el('option', { value: item.brand, text: item.brand })),
    el('option', { value: '__custom__', text: 'Otra marca…' }),
  ]);
  const brandCustom = el('input', {
    name: 'brandCustom', maxlength: 40, placeholder: 'Escribe la marca',
    'aria-label': 'Otra marca', hidden: true,
  });
  const modelSel = el('select', { name: 'model' }, [
    el('option', { value: '', text: 'Selecciona un modelo' }),
  ]);
  const modelCustom = el('input', {
    name: 'modelCustom', maxlength: 40, placeholder: 'Escribe el modelo',
    'aria-label': 'Otro modelo', hidden: true,
  });
  const modelPreview = el('img', { class: 'model-preview', alt: '', hidden: true });

  const typeSel = el('select', { name: 'type' },
    VEHICLE_TYPES.map((t) => el('option', { value: t, text: t })));
  typeSel.value = v.type;
  const fuelTypeSel = el('select', { name: 'fuelType' },
    FUEL_TYPES.map((t) => el('option', { value: t, text: t })));
  fuelTypeSel.value = v.fuelType;

  const form = el('form', { id: 'vehicle-form', noValidate: true }, [
    formRow([
      field('Alias', el('input', { name: 'alias', maxlength: 40, value: v.alias })),
      field('Placa (opcional)', el('input', {
        name: 'plate', maxlength: 16, placeholder: 'AB-123-CD', value: v.plate || '',
      })),
    ]),
    formRow([
      field('Marca', [brandSel, brandCustom]),
      field('Modelo', [modelSel, modelCustom, modelPreview]),
    ]),
    formRow([
      field('Año', el('input', { name: 'year', type: 'number', min: 1950, value: v.year })),
      field(`Odómetro (${distanceUnitLabel()})`, el('input', {
        name: 'odometer', type: 'number', min: 0, step: 'any',
        value: Math.round(toDisplayDistance(v.odometer) * 100) / 100,
      })),
    ]),
    formRow([
      field('Tipo', typeSel),
      field('Combustible', fuelTypeSel),
    ]),
    formGroup('Notas (opcional)', el('textarea', { name: 'notes', value: v.notes || '' })),
  ]);
  body.replaceChildren(form);

  form.odometer.dataset.initial = form.odometer.value;

  const findBrandName = (brand) => {
    const match = VEHICLE_CATALOG.find((item) => item.brand.toLowerCase() === String(brand || '').toLowerCase());
    return match ? match.brand : '';
  };

  function syncFieldModes() {
    const customBrand = brandSel.value === '__custom__';
    brandCustom.hidden = !customBrand;
    modelSel.hidden = customBrand;
    modelSel.disabled = !brandSel.value;
    modelCustom.hidden = customBrand ? false : modelSel.value !== '__custom__';
  }

  function fillModelOptions(selectedModel = '') {
    const models = modelsForBrand(brandSel.value);
    modelSel.replaceChildren(
      el('option', { value: '', text: 'Selecciona un modelo' }),
      ...models.map((m) => el('option', { value: m, text: m })),
      el('option', { value: '__custom__', text: 'Otro modelo…' }),
    );
    const known = models.find((m) => m.toLowerCase() === String(selectedModel || '').toLowerCase());
    modelSel.value = selectedModel ? (known || '__custom__') : '';
    modelCustom.value = modelSel.value === '__custom__' ? selectedModel : '';
  }

  const knownBrand = findBrandName(v.brand);
  brandSel.value = v.brand ? (knownBrand || '__custom__') : '';
  if (brandSel.value === '__custom__') brandCustom.value = v.brand || '';
  fillModelOptions(v.model);
  syncFieldModes();

  brandSel.addEventListener('change', () => {
    if (brandSel.value !== '__custom__') brandCustom.value = '';
    fillModelOptions('');
    syncFieldModes();
    syncModelPreview();
  });
  modelSel.addEventListener('change', () => {
    syncFieldModes();
    syncModelPreview();
  });
  brandCustom.addEventListener('input', syncModelPreview);
  modelCustom.addEventListener('input', syncModelPreview);

  const readBrand = () => (brandSel.value === '__custom__' ? brandCustom.value.trim() : brandSel.value);
  const readModel = () => {
    if (brandSel.value === '__custom__' || modelSel.value === '__custom__') return modelCustom.value.trim();
    return modelSel.value;
  };

  function syncModelPreview() {
    const src = modelImageFor(readBrand(), readModel());
    if (!src) {
      modelPreview.hidden = true;
      modelPreview.removeAttribute('src');
      modelPreview.alt = '';
      return;
    }
    modelPreview.src = src;
    modelPreview.alt = `${readBrand()} ${readModel()}`;
    modelPreview.hidden = false;
  }
  syncModelPreview();

  const footer = modal.el.querySelector('.modal__footer');
  const cancelBtn = el('button', { class: 'btn btn-secondary', dataset: { cancel: '' }, text: 'Cancelar' });
  const saveBtn = el('button', {
    class: 'btn btn-primary', dataset: { save: '' },
    text: isEdit ? 'Guardar cambios' : 'Crear vehículo',
  });
  footer.replaceChildren(cancelBtn, saveBtn);
  cancelBtn.addEventListener('click', () => modal.close());
  saveBtn.addEventListener('click', async () => {
    const rawOdometer = form.odometer.value;
    const unchanged = isEdit && rawOdometer === form.odometer.dataset.initial;
    const data = {
      alias: form.alias.value.trim(),
      plate: form.plate.value.trim(),
      brand: readBrand(),
      model: readModel(),
      year: Number(form.year.value),
      odometer: unchanged ? Number(vehicle.odometer) : Math.round(toKm(Number(rawOdometer)) || 0),
      type: form.type.value,
      fuelType: form.fuelType.value,
      notes: form.notes.value.trim(),
      active: v.active !== false
    };

    const { valid, errors } = validateVehicle(data, { existing: vehicle, allVehicles: vehicles });
    if (!valid) {
      showErrors(form, errors);
      return;
    }

    saveBtn.disabled = true;
    try {
      if (isEdit) await vehiclesRepo.update(vehicle.id, data);
      else await vehiclesRepo.create(data);
      showToast(isEdit ? 'Vehículo actualizado' : 'Vehículo creado', 'success');
      modal.close();
      await onSaved?.();
    } catch (err) {
      showToast(userError(err), 'error');
      saveBtn.disabled = false;
    }
  });

  return modal;
}
