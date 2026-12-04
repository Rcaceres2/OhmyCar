import { Modal } from './Modal.js';
import { showToast } from './Toast.js';
import { formGroup, formRow } from './ui.js';
import { showErrors } from './form.js';
import { localDateInput } from '../utils/dates.js';
import { validatePart } from '../core/validation/validators.js';
import { partsRepo } from '../core/repositories/partsRepo.js';
import { userError } from '../utils/errors.js';
import { el } from '../utils/dom.js';

const CATEGORIES = ['Repuesto', 'Accesorio', 'Consumible', 'Herramienta'];

export function partsModal({ vehicleId, onCreated, existing = null } = {}) {
  const modal = new Modal({ title: existing ? 'Editar repuesto' : 'Nuevo repuesto' });
  modal.open();
  const body = modal.getBody();

  const p = existing || {
    name: '', category: 'Repuesto', brand: '', partNumber: '',
    quantity: 1, unitCost: 0, totalCost: 0, supplier: '', notes: '',
    date: localDateInput(), vehicleId: vehicleId || null,
  };

  const form = el('form', { id: 'part-form', noValidate: true }, [
    formGroup('Nombre', el('input', { id: 'name', name: 'name', maxlength: 60 }), { forId: 'name', error: true }),
    formRow([
      formGroup('Categoría', el('select', { id: 'category', name: 'category' },
        CATEGORIES.map((c) => el('option', { value: c, text: c }))), { forId: 'category' }),
      formGroup('Fecha', el('input', { id: 'date', name: 'date', type: 'date' }), { forId: 'date', error: true }),
    ]),
    formRow([
      formGroup('Marca', el('input', { id: 'brand', name: 'brand' }), { forId: 'brand' }),
      formGroup('N° de parte', el('input', { id: 'partNumber', name: 'partNumber' }), { forId: 'partNumber' }),
    ]),
    formRow([
      formGroup('Cantidad', el('input', { id: 'quantity', name: 'quantity', type: 'number', min: 1, step: 1 }), { forId: 'quantity', error: true }),
      formGroup('Costo unitario', el('input', { id: 'unitCost', name: 'unitCost', type: 'number', step: '0.01', min: 0 }), { forId: 'unitCost', error: true }),
    ]),
    formRow([
      formGroup('Costo total', el('input', { id: 'totalCost', name: 'totalCost', type: 'number', step: '0.01', min: 0 }), { forId: 'totalCost', error: true }),
      formGroup('Proveedor', el('input', { id: 'supplier', name: 'supplier' }), { forId: 'supplier' }),
    ]),
    formGroup('Notas', el('textarea', { id: 'notes', name: 'notes' }), { forId: 'notes' }),
  ]);
  body.replaceChildren(form);

  const nameInput = form.querySelector('[name="name"]');
  nameInput.value = p.name;
  form.category.value = p.category;
  form.date.value = p.date;
  form.brand.value = p.brand || '';
  form.partNumber.value = p.partNumber || '';
  form.quantity.value = p.quantity;
  form.unitCost.value = p.unitCost;
  form.totalCost.value = p.totalCost;
  form.supplier.value = p.supplier || '';
  form.notes.value = p.notes || '';

  const recalc = () => {
    const q = Number(form.quantity.value) || 0;
    const u = Number(form.unitCost.value) || 0;
    if (!form.totalCost.dataset.touched) form.totalCost.value = (q * u).toFixed(2);
  };
  form.quantity.addEventListener('input', recalc);
  form.unitCost.addEventListener('input', recalc);
  form.totalCost.addEventListener('input', () => { form.totalCost.dataset.touched = '1'; });

  const cancelBtn = el('button', { class: 'btn btn-secondary', dataset: { cancel: '' }, text: 'Cancelar' });
  const saveBtn = el('button', { class: 'btn btn-primary', dataset: { save: '' }, text: 'Guardar' });
  modal.setFooter([cancelBtn, saveBtn]);

  const footer = modal.el.querySelector('.modal__footer');
  footer.querySelector('[data-cancel]').addEventListener('click', () => modal.close());

  footer.querySelector('[data-save]').addEventListener('click', async () => {
    const data = {
      name: nameInput.value.trim(),
      category: form.category.value,
      date: form.date.value,
      brand: form.brand.value.trim(),
      partNumber: form.partNumber.value.trim(),
      quantity: Number(form.quantity.value),
      unitCost: Number(form.unitCost.value) || 0,
      totalCost: Number(form.totalCost.value) || 0,
      supplier: form.supplier.value.trim(),
      notes: form.notes.value.trim(),
      vehicleId: p.vehicleId || null,
    };

    const { valid, errors } = validatePart(data, { existing: p.id ? p : null });

    if (!valid) {
      showErrors(form, errors);
      return;
    }

    try {
      if (p.id) {
        await partsRepo.update(p.id, data);
        showToast('Repuesto actualizado', 'success');
      } else {
        const id = await partsRepo.create(data);
        data.id = id;
        showToast('Repuesto guardado', 'success');
      }

      modal.close();
      if (onCreated) onCreated(data);
    } catch (err) {
      showToast(userError(err), 'error');
    }
  });
  
  return modal;
}
