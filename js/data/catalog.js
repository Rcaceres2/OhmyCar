export const VEHICLE_CATALOG = [
  { brand: 'Toyota', models: ['Corolla', 'Camry', 'Hilux'] },
  { brand: 'Honda', models: ['Civic', 'Accord', 'CR-V'] },
  { brand: 'Ford', models: ['Focus', 'F-150', 'Explorer'] },
  { brand: 'Chevrolet', models: ['Aveo', 'Cruze', 'Silverado'] },
  { brand: 'Nissan', models: ['Versa', 'Sentra', 'Frontier'] },
  { brand: 'Hyundai', models: ['Accent', 'Elantra', 'Tucson'] },
  { brand: 'Kia', models: ['Rio', 'Cerato', 'Sportage'] },
  { brand: 'Mazda', models: ['Mazda 2', 'Mazda 3', 'CX-5'] },
  { brand: 'Volkswagen', models: ['Gol', 'Jetta', 'Tiguan'] },
  { brand: 'Renault', models: ['Logan', 'Sandero', 'Duster'] },
  { brand: 'Peugeot', models: ['208', '308', '3008'] },
  { brand: 'Jeep', models: ['Renegade', 'Compass', 'Wrangler'] },
  { brand: 'Mitsubishi', models: ['Lancer', 'Montero', 'L200'] },
  { brand: 'Suzuki', models: ['Swift', 'Vitara', 'Jimny'] },
  { brand: 'Fiat', models: ['Mobi', 'Argo', 'Cronos'] },
];

export function modelsForBrand(brand) {
  const entry = VEHICLE_CATALOG.find((item) => item.brand.toLowerCase() === String(brand || '').toLowerCase());
  return entry ? entry.models : [];
}
