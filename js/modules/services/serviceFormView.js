import { servicesRepo } from '../../core/repositories/servicesRepo.js';
import { vehiclesRepo } from '../../core/repositories/vehiclesRepo.js';
import { partsRepo } from '../../core/repositories/partsRepo.js';
import { fuelLogsRepo } from '../../core/repositories/fuelLogsRepo.js';
import { odometerForValidation, odometerAfterSave, odometerAfterDelete } from '../../domain/odometer.js';
import { computeServiceTotal } from '../../domain/serviceTotals.js';
import { validateService } from '../../core/validation/validators.js';
import { formatCurrency, toDisplayDistance, toKm } from '../../utils/format.js';
import { localDateTimeInput } from '../../utils/dates.js';
import { prefs } from '../../core/preferences.js';
import { confirmDialog } from '../../common/ConfirmDialog.js';
import { showToast } from '../../common/Toast.js';
import { loadingState } from '../../common/LoadingState.js';
import { errorState } from '../../common/ErrorState.js';
import { partsModal } from '../../common/PartFormModal.js';
import { backHeader, card, formGroup, formRow, listItem, buttonBar, actionButton } from '../../common/ui.js';
import { showErrors } from '../../common/form.js';
import { createServiceForm } from './serviceFormFields.js';
import { userError } from '../../utils/errors.js';
import { el } from '../../utils/dom.js';

export async function serviceFormView(container, id) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando servicio…'));
  const isEdit = !!id && id !== 'new';

  try {
    const [vehicles, parts, services, fuelLogs] = await Promise.all([
      vehiclesRepo.getAll(), partsRepo.getAll(), servicesRepo.getAll(), fuelLogsRepo.getAll()
    ]);
    const partsById = new Map(parts.map((p) => [p.id, p]));
    const linkedPartIds = new Set(
      services
        .filter((s) => !isEdit || String(s.id) !== String(id))
        .flatMap((s) => s.partIds || [])
    );

    let service = isEdit ? await servicesRepo.getById(id) : null;
    if (isEdit && !service) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Servicio no encontrado', text: `No existe el servicio ${id}.` }));
      return;
    }

    const activeVehicles = vehicles.filter((v) => v.active || (service && v.id === service.vehicleId));
    if (!isEdit && activeVehicles.length === 0) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Sin vehículos activos', text: 'Reactiva o crea un vehículo para registrar un servicio.', linkTo: '#vehicles', linkLabel: 'Ir a Vehículos' }));
      return;
    }

    let tasks = service ? [...(service.tasks || [])] : [];
    let partIds = service ? [...(service.partIds || [])] : [];

    let vehicleChanged = false;

    const preferred = activeVehicles.find((x) => String(x.id) === String(prefs.getDefaultVehicle())) || activeVehicles[0];
    const v = service || {
      vehicleId: preferred?.id || '', type: 'maintenance', category: 'General',
      date: localDateTimeInput(), odometer: preferred?.odometer || 0,
      workshop: '', description: '', laborCost: 0, notes: '', status: 'completed',
    };

    container.replaceChildren();
    const backHref = isEdit ? `#service/${encodeURIComponent(id)}` : '#services';
    container.appendChild(backHeader({
      href: backHref,
      title: isEdit ? 'Editar servicio' : 'Nuevo servicio',
    }));

    const form = createServiceForm(activeVehicles);
    const formWrap = card([form]);
    container.appendChild(formWrap);

    form.vehicleId.value = String(v.vehicleId ?? '');
    form.date.value = (v.date || '').slice(0, 16);
    form.type.value = v.type;
    form.category.value = v.category;
    form.odometer.value = Math.round(toDisplayDistance(v.odometer) * 100) / 100;
    form.odometer.dataset.initial = form.odometer.value;
    form.workshop.value = v.workshop || '';
    form.description.value = v.description || '';
    form.laborCost.value = v.laborCost || 0;
    form.status.value = v.status || 'completed';
    form.notes.value = v.notes || '';

    const refreshTasks = () => {
      const wrap = form.querySelector('#tasks-list');
      wrap.replaceChildren();
      tasks.forEach((t, i) => {
        const nameInput = el('input', { dataset: { tName: '' }, value: t.name || '' });
        const costInput = el('input', { dataset: { tCost: '' }, type: 'number', step: '0.01', min: 0, value: Number(t.cost) || 0 });
        const notesInput = el('input', { dataset: { tNotes: '' }, value: t.notes || '' });
        const delBtn = el('button', { type: 'button', class: 'btn btn-danger btn-sm', dataset: { tDel: '' }, text: 'Eliminar' });
        const row = formRow([
          formGroup('Tarea', nameInput),
          formGroup('Costo', costInput),
          formGroup('Notas', notesInput),
          delBtn,
        ], { className: 'task-row' });
        nameInput.addEventListener('input', (e) => { tasks[i].name = e.target.value; updateTotal(); });
        costInput.addEventListener('input', (e) => { tasks[i].cost = Number(e.target.value) || 0; updateTotal(); });
        notesInput.addEventListener('input', (e) => { tasks[i].notes = e.target.value; });
        delBtn.addEventListener('click', () => { tasks.splice(i, 1); refreshTasks(); updateTotal(); });
        wrap.appendChild(row);
      });
    };

    const refreshParts = () => {
      const wrap = form.querySelector('#parts-list');
      wrap.replaceChildren();
      if (partIds.length === 0) {
        wrap.appendChild(el('p', { class: 'text-muted', text: 'Sin repuestos asociados.' }));
      } else {
        partIds.forEach((pid) => {
          const p = partsById.get(pid);
          if (!p) return;
          const unlink = el('button', { type: 'button', class: 'btn btn-secondary btn-sm', text: 'Desasociar' });
          unlink.addEventListener('click', async () => {
            const ok = await confirmDialog({ title: 'Desasociar repuesto', message: `"${p.name}" volverá a quedar pendiente.`, confirmText: 'Desasociar', danger: true });
            if (!ok) return;
            partIds = partIds.filter((x) => x !== pid);
            refreshParts();
            updateTotal();
          });
          wrap.appendChild(listItem({
            title: p.name,
            meta: `${p.category} · ${formatCurrency(p.totalCost)}`,
            actions: [unlink],
          }));
        });
      }
      refreshPendingParts();
    };

    const refreshPendingParts = () => {
      const select = form.querySelector('#pending-part');
      if (!select) return;
      const currentVehicle = Number(form.vehicleId.value);
      const pending = parts.filter((p) => !partIds.includes(p.id) && !linkedPartIds.has(p.id) && (p.vehicleId == null || Number(p.vehicleId) === currentVehicle));
      select.replaceChildren(
        el('option', { value: '', text: '— Selecciona —' }),
        ...pending.map((p) => el('option', { value: String(p.id), text: `${p.name} · ${formatCurrency(p.totalCost)}` })),
      );
      select.disabled = pending.length === 0;
      const linkBtn = form.querySelector('#link-part');
      if (linkBtn) linkBtn.disabled = pending.length === 0;
    };

    const updateTotal = () => {
      const current = readForm(form, service);
      current.partIds = partIds;
      current.tasks = tasks;
      form.querySelector('#service-total').textContent = formatCurrency(computeServiceTotal(current, partsById));
    };

    form.querySelector('#add-task').addEventListener('click', () => { tasks.push({ name: '', cost: 0, notes: '' }); refreshTasks(); });
    form.querySelector('#link-part').addEventListener('click', () => {
      const select = form.querySelector('#pending-part');
      const pid = Number(select.value);
      if (!pid) return;
      if (!partIds.includes(pid)) partIds.push(pid);
      refreshParts(); updateTotal();
    });
    form.querySelector('#add-part').addEventListener('click', () => {
      const vehicleId = Number(form.vehicleId.value) || null;
      partsModal({ vehicleId, onCreated: (newPart) => {
        partsById.set(newPart.id, newPart);
        if (!partIds.includes(newPart.id)) partIds.push(newPart.id);
        refreshParts(); updateTotal();
      } });
    });

    form.vehicleId.addEventListener('change', () => {
      const selected = vehicles.find((x) => x.id === Number(form.vehicleId.value));
      const untouchedOdometer = !isEdit || form.odometer.value === form.odometer.dataset.initial;
      if (selected && untouchedOdometer) {
        form.odometer.value = Math.round(toDisplayDistance(selected.odometer) * 100) / 100;
        form.odometer.dataset.initial = form.odometer.value;
      }
      vehicleChanged = true;
      refreshParts(); updateTotal();
    });

    form.querySelectorAll('input, select, textarea').forEach((input) => input.addEventListener('input', updateTotal));
    refreshTasks(); refreshParts(); updateTotal();

    const footer = buttonBar([], { className: 'form-actions' });
    if (isEdit) {
      const delBtn = actionButton('Eliminar', { variant: 'danger', onClick: async () => {
        const ok = await confirmDialog({ title: 'Eliminar servicio', message: 'Los repuestos asociados quedarán pendientes.', confirmText: 'Eliminar', danger: true });
        if (!ok) return;
        try {
          await servicesRepo.delete(service.id);
          const vehicle = vehicles.find((x) => x.id === service.vehicleId);
          const remaining = services.filter((s) => String(s.id) !== String(service.id));
          const target = odometerAfterDelete(vehicle, service, remaining, fuelLogs);
          if (target !== null) await vehiclesRepo.update(vehicle.id, { odometer: target });
          showToast('Servicio eliminado', 'success');
          location.hash = '#services';
        } catch (err) { showToast(userError(err), 'error'); }
      } });
      footer.appendChild(delBtn);
    }
    const saveBtn = el('button', { class: 'btn btn-primary', text: isEdit ? 'Guardar cambios' : 'Crear servicio' });
    saveBtn.addEventListener('click', async () => {
      const data = readForm(form, service, { vehicleChanged });
      data.tasks = tasks;
      data.partIds = partIds;
      const vehicle = vehicles.find((x) => x.id === data.vehicleId);
      const otherServices = services.filter((s) => !service || String(s.id) !== String(service.id));
      const sameVehicle = !!service && !!vehicle && String(service.vehicleId) === String(data.vehicleId);
      const currentOdometer = odometerForValidation(vehicle, service, otherServices, fuelLogs);
      const { valid, errors } = validateService(data, { existing: service, currentOdometer });

      showErrors(form, errors);
      const tasksErr = form.querySelector('[data-tasks-error]');
      if (tasksErr) tasksErr.textContent = errors.tasks || '';
      if (!valid) return;
      saveBtn.disabled = true;
      try {
        let savedId = service ? service.id : null;
        if (isEdit) await servicesRepo.update(service.id, data);
        else savedId = await servicesRepo.create(data);
        if (service && !sameVehicle) {
          const oldVehicle = vehicles.find((x) => x.id === service.vehicleId);
          const oldRemaining = services.filter((s) => String(s.id) !== String(service.id));
          const target = odometerAfterDelete(oldVehicle, service, oldRemaining, fuelLogs);
          if (target !== null) await vehiclesRepo.update(oldVehicle.id, { odometer: target });
        }
        if (vehicle) {
          const target = odometerAfterSave({
            vehicle, previous: service, services: otherServices, fuelLogs,
            odometer: data.odometer, countOdometer: data.status === 'completed',
          });
          if (target !== null) await vehiclesRepo.update(vehicle.id, { odometer: target });
        }
        showToast(isEdit ? 'Servicio actualizado' : 'Servicio creado', 'success');
        location.hash = savedId ? `#service/${savedId}` : '#services';
      } catch (err) { showToast(userError(err), 'error'); saveBtn.disabled = false; }
    });
    footer.appendChild(saveBtn);
    formWrap.appendChild(footer);

  } catch (err) {
    container.replaceChildren();
    container.appendChild(errorState({ title: 'Error al cargar servicio', text: userError(err) }));
  }
  return () => {};
}

function readForm(form, original = null, { vehicleChanged = false } = {}) {
  const rawOdometer = form.odometer.value;
  const unchanged = original && !vehicleChanged && rawOdometer === form.odometer.dataset.initial;
  const odometer = unchanged ? Number(original.odometer) || 0 : Math.round(toKm(Number(rawOdometer)) || 0);
  return {
    vehicleId: Number(form.vehicleId.value),
    date: form.date.value,
    type: form.type.value,
    category: form.category.value,
    odometer,
    workshop: form.workshop.value.trim(),
    description: form.description.value.trim(),
    laborCost: Number(form.laborCost.value) || 0,
    status: form.status.value,
    notes: form.notes.value.trim(),
  };
}
