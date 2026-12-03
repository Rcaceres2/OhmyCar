import { preferences } from '../core/preferences.js';

const pad = (n) => String(n).padStart(2, '0');

export function localDateInput(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function localDateTimeInput(date = new Date()) {
  return `${localDateInput(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function parse(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value) {
  const date = parse(value);
  if (!date) return '—';
  const y = String(date.getFullYear());
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const fmt = preferences.getDateFormat() || 'dd/MM/yyyy';
  
  if (fmt === 'MM/dd/yyyy') return `${m}/${d}/${y}`;
  if (fmt === 'yyyy-MM-dd') return `${y}-${m}-${d}`;
  return `${d}/${m}/${y}`;
}

export function formatDateTime(value) {
  const date = parse(value);
  if (!date) return '—';
  return `${formatDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
