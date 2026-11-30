import { validateVehicle } from '../../domain/vehicleModel.js';

export function checkVehicle(data, options) {
  return validateVehicle(data, options);
}

export function validateService(data, { existing = null, currentOdometer = 0 } = {}) {
  const errors = {};

  if (!data.vehicleId) errors.vehicleId = 'Selecciona un vehículo.';
  if (!data.type) errors.type = 'Selecciona el tipo (Mantenimiento o Reparación).';
  if (!data.category) errors.category = 'Selecciona la categoría.';
  
  if (!data.date) {
    errors.date = 'La fecha es obligatoria.';
  } else {
    const d = new Date(data.date);
    if (Number.isNaN(d.getTime())) {
      errors.date = 'Fecha inválida.';
    } else if (d.getTime() > Date.now() && data.status !== 'pending') {
      errors.date = 'La fecha no puede ser futura (salvo servicios pendientes).';
    }
  }

  const odo = Number(data.odometer);
  const isUnchangedOdometer = existing && odo === existing.odometer;
  
  if (!Number.isInteger(odo) || odo < 0) {
    errors.odometer = 'El odómetro debe ser un entero ≥ 0.';
  } else if (!isUnchangedOdometer && odo < currentOdometer) {
    errors.odometer = `El odómetro no puede ser menor al actual (${formatNum(currentOdometer)} km).`;
  }

  const hasTask = (data.tasks || []).some((t) => t.name && t.name.trim());
  const hasDesc = (data.description || '').trim().length > 0;
  if (!hasTask && !hasDesc) {
    errors.description = 'Agrega al menos una tarea o una descripción.';
  }

  const hasLaborCost = Number(data.laborCost) > 0;
  const tasksHaveCost = (data.tasks || []).some(t => Number(t.cost) > 0);
  if (tasksHaveCost && hasLaborCost) {
    errors.laborCost = 'Registra la mano de obra en el campo o en las tareas, no en ambos.';
  }

  for (const t of (data.tasks || [])) {
    if (Number(t.cost) < 0) { 
      errors.tasks = 'Los costos de las tareas no pueden ser negativos.'; 
      break; 
    }
  }
  if (Number(data.laborCost) < 0) {
    errors.laborCost = 'La mano de obra no puede ser negativa.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validatePart(data, { existing = null } = {}) {
  const errors = {};

  const name = (data.name || '').trim();
  if (name.length < 1 || name.length > 60) {
    errors.name = 'El nombre debe tener entre 1 y 60 caracteres.';
  }

  const qty = Number(data.quantity);
  if (!Number.isInteger(qty) || qty < 1) {
    errors.quantity = 'La cantidad debe ser un entero mayor o igual a 1.';
  }

  if (Number(data.unitCost) < 0) errors.unitCost = 'El costo unitario no puede ser negativo.';
  if (Number(data.totalCost) < 0) errors.totalCost = 'El costo total no puede ser negativo.';

  if (!data.date) {
    errors.date = 'La fecha es obligatoria.';
  } else {
    const d = new Date(data.date);
    const raw = String(data.date);
    if (Number.isNaN(d.getTime())) {
      errors.date = 'Fecha inválida.';
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      if (raw > localDateString()) errors.date = 'La fecha no puede ser posterior a hoy.';
    } else if (d.getTime() > Date.now()) {
      errors.date = 'La fecha no puede ser posterior a hoy.';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateFuelLog(data, { existing = null, currentOdometer = 0 } = {}) {
  const errors = {};

  if (!data.vehicleId) errors.vehicleId = 'Selecciona un vehículo.';
  if (!data.date) {
    errors.date = 'La fecha es obligatoria.';
  } else {
    const d = new Date(data.date);
    if (Number.isNaN(d.getTime())) errors.date = 'Fecha inválida.';
    else if (d.getTime() > Date.now()) errors.date = 'La fecha no puede ser futura.';
  }

  const liters = Number(data.liters);
  if (!Number.isFinite(liters) || liters <= 0 || liters > 500) {
    errors.liters = 'Los litros deben ser mayores a 0 y hasta 500.';
  }

  if (Number(data.pricePerLiter) < 0) errors.pricePerLiter = 'El precio por litro no puede ser negativo.';

  const odo = Number(data.odometer);
  const isUnchangedOdometer = existing && odo === existing.odometer;

  if (!Number.isInteger(odo) || odo < 0) {
    errors.odometer = 'El odómetro debe ser un entero ≥ 0.';
  } else if (!isUnchangedOdometer && odo < currentOdometer) {
    errors.odometer = `El odómetro no puede ser menor al actual (${formatNum(currentOdometer)} km).`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

function formatNum(n) {
  return new Intl.NumberFormat('es-VE').format(Number(n) || 0);
}

function localDateString(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}