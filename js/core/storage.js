const PREFIX = 'vm.';

function safeGet(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch { 
    return fallback; 
  }
}

function safeSet(key, value) {
  try { 
    localStorage.setItem(PREFIX + key, JSON.stringify(value)); 
  } catch (err) { 
    console.warn('No se pudo guardar en LocalStorage', err); 
  }
}

export const prefs = {
  getTheme: () => safeGet('theme', 'light'),
  setTheme: (v) => safeSet('theme', v),
  getDistanceUnit: () => safeGet('distanceUnit', 'km'),
  setDistanceUnit: (v) => safeSet('distanceUnit', v),
  getCurrency: () => safeGet('currency', 'USD'),
  setCurrency: (v) => safeSet('currency', v),
  getDateFormat: () => safeGet('dateFormat', 'dd/MM/yyyy'),
  setDateFormat: (v) => safeSet('dateFormat', v),
  getDefaultVehicle: () => safeGet('defaultVehicle', null),
  setDefaultVehicle: (v) => safeSet('defaultVehicle', v),
  getLastView: () => safeGet('lastView', '#dashboard'),
  setLastView: (v) => safeSet('lastView', v),
  getDashboardFilters: () => safeGet('dashboardFilters', null),
  setDashboardFilters: (v) => safeSet('dashboardFilters', v),
};

export function applyTheme() {
  document.documentElement.setAttribute('data-theme', prefs.getTheme());
}

export function getAllPrefs() {
  return {
    theme: prefs.getTheme(),
    distanceUnit: prefs.getDistanceUnit(),
    currency: prefs.getCurrency(),
    dateFormat: prefs.getDateFormat(),
    defaultVehicle: prefs.getDefaultVehicle(),
  };
}

export function applyPrefsFromBackup(p) {
  if (!p) return;
  if (p.theme) prefs.setTheme(p.theme);
  if (p.distanceUnit) prefs.setDistanceUnit(p.distanceUnit);
  if (p.currency) prefs.setCurrency(p.currency);
  if (p.dateFormat) prefs.setDateFormat(p.dateFormat);
  if (Object.prototype.hasOwnProperty.call(p, 'defaultVehicle')) {
    prefs.setDefaultVehicle(p.defaultVehicle);
  }
  applyTheme();
}

export function clearAllPrefs() {
  const keysToRemove = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(PREFIX)) keysToRemove.push(key);
  }
  keysToRemove.forEach(k => localStorage.removeItem(k));
}
