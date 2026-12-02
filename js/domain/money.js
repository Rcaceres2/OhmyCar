export function roundMoney(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return 0;
  return Number(n.toFixed(2));
}

export function sumMoney(values) {
  const total = (values || []).reduce((acc, v) => acc + (Number(v) || 0), 0);
  return roundMoney(total);
}

export function formatMoney(value, currency = 'USD') {
  return new Intl.NumberFormat('es-VE', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2
  }).format(Number(value) || 0);
}