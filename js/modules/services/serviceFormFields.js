import {
  formGroup, formRow, formSectionTitle, contentSlot, detailBlock, detailValue,
} from '../../common/ui.js';
import { field } from '../../common/form.js';
import { distanceUnitLabel } from '../../utils/format.js';
import { el } from '../../utils/dom.js';

const CATEGORIES = ['Motor', 'Frenos', 'Neumáticos', 'Fluidos', 'Eléctrico', 'Suspensión', 'Transmisión', 'General'];

/** Construye el formulario de servicio (solo campos; la vista pone valores y eventos). */
export function createServiceForm(vehicles) {
  const vehicleSel = el('select', { id: 'vehicleId', name: 'vehicleId' },
    vehicles.map((x) => el('option', { value: String(x.id), text: x.alias })));
  const dateInp = el('input', { id: 'date', name: 'date', type: 'datetime-local' });
  const typeSel = el('select', { id: 'type', name: 'type' }, [
    el('option', { value: 'maintenance', text: 'Mantenimiento' }),
    el('option', { value: 'repair', text: 'Reparación' }),
  ]);
  const categorySel = el('select', { id: 'category', name: 'category' },
    CATEGORIES.map((c) => el('option', { value: c, text: c })));
  const odometerInp = el('input', { id: 'odometer', name: 'odometer', type: 'number', min: 0, step: 'any' });
  const workshopInp = el('input', { id: 'workshop', name: 'workshop' });
  const descriptionInp = el('textarea', { id: 'description', name: 'description' });
  const laborCostInp = el('input', { id: 'laborCost', name: 'laborCost', type: 'number', step: '0.01', min: 0 });
  const statusSel = el('select', { id: 'status', name: 'status' }, [
    el('option', { value: 'completed', text: 'Completado' }),
    el('option', { value: 'pending', text: 'Pendiente' }),
  ]);
  const notesInp = el('textarea', { id: 'notes', name: 'notes' });

  const addTaskBtn = el('button', { type: 'button', class: 'btn btn-secondary btn-sm', id: 'add-task', text: '+ Agregar tarea' });
  const tasksError = el('p', { class: 'form-error', dataset: { tasksError: '' } });
  const pendingPartSel = el('select', { id: 'pending-part' }, [
    el('option', { value: '', text: '— Selecciona —' }),
  ]);
  const linkPartBtn = el('button', { type: 'button', class: 'btn btn-secondary btn-sm', id: 'link-part', text: 'Asociar existente' });
  const addPartBtn = el('button', { type: 'button', class: 'btn btn-secondary btn-sm', id: 'add-part', text: '+ Registrar repuesto' });
  const totalValue = detailValue({ id: 'service-total' });

  return el('form', { id: 'service-form', noValidate: true }, [
    formRow([
      field('Vehículo', vehicleSel, { forId: 'vehicleId' }),
      field('Fecha y hora', dateInp, { forId: 'date' }),
    ]),
    formRow([
      field('Tipo', typeSel, { forId: 'type' }),
      field('Categoría', categorySel, { forId: 'category' }),
    ]),
    formRow([
      field(`Odómetro (${distanceUnitLabel()})`, odometerInp, { forId: 'odometer' }),
      field('Taller (opcional)', workshopInp, { forId: 'workshop' }),
    ]),
    field('Descripción', descriptionInp, { forId: 'description' }),
    formRow([
      field('Mano de obra', laborCostInp, { forId: 'laborCost' }),
      field('Estado', statusSel, { forId: 'status', error: false }),
    ]),
    field('Notas', notesInp, { forId: 'notes', error: false }),
    formSectionTitle('Tareas realizadas'),
    contentSlot({ id: 'tasks-list' }),
    addTaskBtn,
    tasksError,
    formSectionTitle('Repuestos utilizados'),
    contentSlot({ id: 'parts-list' }),
    formRow([
      formGroup('Repuesto pendiente', pendingPartSel, { forId: 'pending-part', className: 'form-group--grow' }),
      formGroup(null, linkPartBtn, { className: 'form-group--auto' }),
    ], { className: 'form-row--actions' }),
    addPartBtn,
    detailBlock('Costo total', null, { large: true, valueEl: totalValue }),
  ]);
}
