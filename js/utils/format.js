import { preferences } from '../core/preferences.js';

const KM_PER_MI = 1.609344;

export function currencyCode() {
  return preferences.getCurrency() || 'USD';
}

export function formatCurrency(value) {
  const n = Number(value) || 0;
  const currency = currencyCode();
  try {
    return new Intl.NumberFormat('es-VE', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return `${new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 }).format(n)} ${currency}`;
  }
}

export function formatNumber(value, options = {}) {
  return new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2, ...options }).format(Number(value) || 0);
}

export function distanceUnit() {
  return preferences.getDistanceUnit() === 'mi' ? 'mi' : 'km';
}

export function distanceUnitLabel() {
  return distanceUnit();
}

export function toDisplayDistance(km) {
  const n = Number(km) || 0;
  return distanceUnit() === 'mi' ? n / KM_PER_MI : n;
}

export function toKm(value) {
  const n = Number(value) || 0;
  return distanceUnit() === 'mi' ? n * KM_PER_MI : n;
}

export function formatDistance(km, { decimals = 0 } = {}) {
  const value = toDisplayDistance(km);
  const formatted = new Intl.NumberFormat('es-VE', { maximumFractionDigits: decimals }).format(value);
  return `${formatted} ${distanceUnit()}`;
}

export function formatEfficiency(kmPerLiter) {
  const value = toDisplayDistance(kmPerLiter);
  return `${new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 }).format(value)} ${distanceUnit()}/l`;
}
