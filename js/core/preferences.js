import { prefs as storagePrefs, applyTheme, getAllPrefs, applyPrefsFromBackup, clearAllPrefs } from './storage.js';

export const preferences = {
  getTheme: () => storagePrefs.getTheme(),
  setTheme: (theme) => {
    storagePrefs.setTheme(theme);
    applyTheme(); 
  },

  getDistanceUnit: () => storagePrefs.getDistanceUnit(),
  setDistanceUnit: (unit) => storagePrefs.setDistanceUnit(unit),

  getCurrency: () => storagePrefs.getCurrency(),
  setCurrency: (currency) => storagePrefs.setCurrency(currency),

  getDateFormat: () => storagePrefs.getDateFormat(),
  setDateFormat: (format) => storagePrefs.setDateFormat(format),

  getDefaultVehicle: () => storagePrefs.getDefaultVehicle(),
  setDefaultVehicle: (vehicleId) => storagePrefs.setDefaultVehicle(vehicleId),

  getLastView: () => storagePrefs.getLastView(),
  setLastView: (view) => storagePrefs.setLastView(view),

  getDashboardFilters: () => storagePrefs.getDashboardFilters(),
  setDashboardFilters: (filters) => storagePrefs.setDashboardFilters(filters),

  getAll: () => getAllPrefs(),
  restoreFromBackup: (data) => applyPrefsFromBackup(data),
  clearAll: () => clearAllPrefs(),

  formatDistance: (km) => {
    const unit = storagePrefs.getDistanceUnit();
    if (unit === 'mi') {
      const miles = km * 0.621371;
      return `${miles.toLocaleString('es-VE', { maximumFractionDigits: 1 })} mi`;
    }
    return `${Number(km).toLocaleString('es-VE')} km`;
  }
};

export const prefs = preferences;