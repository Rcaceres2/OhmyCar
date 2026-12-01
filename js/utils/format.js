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
