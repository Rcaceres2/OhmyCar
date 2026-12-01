export const VEHICLE_TYPES = ['Sedán', 'Hatchback', 'SUV', 'Camioneta', 'Van', 'Motocicleta', 'Deportivo'];
export const FUEL_TYPES = ['Gasolina', 'Diésel', 'Híbrido', 'Eléctrico', 'GLP'];

export function validateVehicle(data, { existing = null, allVehicles = [] } = {}) {
  const errors = {};
  const alias = (data.alias || '').trim();
  const brand = (data.brand || '').trim();
  const model = (data.model || '').trim();
  
  if (alias.length < 1 || alias.length > 40) errors.alias = 'El alias debe tener entre 1 y 40 caracteres.';
  if (brand.length < 1 || brand.length > 40) errors.brand = 'La marca debe tener entre 1 y 40 caracteres.';
  if (model.length < 1 || model.length > 40) errors.model = 'El modelo debe tener entre 1 y 40 caracteres.';
  
  const year = Number(data.year);
  const maxYear = new Date().getFullYear() + 1;
  if (!Number.isInteger(year) || year < 1950 || year > maxYear) errors.year = `El año debe estar entre 1950 y ${maxYear}.`;
  
  const plate = (data.plate || '').trim();
  const normalizePlate = (value) => String(value || '').replace(/[\s-]/g, '').toUpperCase();
  if (plate) {
    const normalized = normalizePlate(plate);
    if (!/^[A-Z0-9]{1,10}$/.test(normalized)) {
      errors.plate = 'La placa debe ser alfanumérica (máx. 10 caracteres, sin contar guiones).';
    } else {
      const conflict = allVehicles.find((v) => 
        v.active && 
        v.plate && 
        normalizePlate(v.plate) === normalized && 
        (!existing || v.id !== existing.id)
      );
      if (conflict) errors.plate = 'Ya existe un vehículo activo con esa placa.';
    }
  }
  
  const odo = Number(data.odometer);
  if (!Number.isInteger(odo) || odo < 0 || odo > 9999999) {
    errors.odometer = 'El odómetro debe ser un entero entre 0 y 9.999.999.';
  } else if (existing && odo < existing.odometer) {
    errors.odometer = `El odómetro no puede ser menor al actual (${formatNum(existing.odometer)} km).`;
  }
  
  if (!VEHICLE_TYPES.includes(data.type)) errors.type = 'Selecciona un tipo válido.';
  if (!FUEL_TYPES.includes(data.fuelType)) errors.fuelType = 'Selecciona un combustible válido.';
  
  return { valid: Object.keys(errors).length === 0, errors };
}

function formatNum(n) { 
  return new Intl.NumberFormat('es-VE').format(Number(n) || 0); 
}