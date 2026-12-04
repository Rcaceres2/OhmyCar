import { preferences } from '../../core/preferences.js';
import { exportBackup, importBackup, validateBackup } from '../../core/backup.js';
import { clearAll } from '../../core/db.js';
import { clearAllPrefs } from '../../core/storage.js';
import { vehiclesRepo } from '../../core/repositories/vehiclesRepo.js';
import { showToast } from '../../common/Toast.js';
import { confirmDialog } from '../../common/ConfirmDialog.js';
import { loadingState } from '../../common/LoadingState.js';
import { pageHeader, card, formGroup, formRow, actionButton, buttonBar, } from '../../common/ui.js';
import { userError } from '../../utils/errors.js';
import { el } from '../../utils/dom.js';

export async function settingsView(container) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando ajustes…'));
  const vehicles = await vehiclesRepo.getAll();
  const activeVehicles = vehicles.filter((v) => v.active);
  const storedDefault = preferences.getDefaultVehicle();
  const defaultVehicle = vehicles.find((v) => String(v.id) === String(storedDefault));
  if (storedDefault != null && (!defaultVehicle || !defaultVehicle.active)) {
    preferences.setDefaultVehicle(null);
  }
  container.replaceChildren();

  container.appendChild(pageHeader('Ajustes'));

  const themeSel = el('select', { dataset: { pref: 'theme' } }, [
    el('option', { value: 'light', text: 'Claro' }),
    el('option', { value: 'dark', text: 'Oscuro' }),
  ]);
  const distanceSel = el('select', { dataset: { pref: 'distanceUnit' } }, [
    el('option', { value: 'km', text: 'Kilómetros' }),
    el('option', { value: 'mi', text: 'Millas' }),
  ]);
  const currencySel = el('select', { dataset: { pref: 'currency' } }, [
    el('option', { value: 'USD', text: 'USD' }),
    el('option', { value: 'EUR', text: 'EUR' }),
    el('option', { value: 'VES', text: 'VES' }),
  ]);
  const dateSel = el('select', { dataset: { pref: 'dateFormat' } }, [
    el('option', { value: 'dd/MM/yyyy', text: 'dd/MM/yyyy' }),
    el('option', { value: 'MM/dd/yyyy', text: 'MM/dd/yyyy' }),
    el('option', { value: 'yyyy-MM-dd', text: 'yyyy-MM-dd' }),
  ]);
  const defaultVehicleSel = el('select', { dataset: { pref: 'defaultVehicle' } }, [
    el('option', { value: '', text: 'Ninguno' }),
    ...activeVehicles.map((v) => el('option', { value: String(v.id), text: v.alias })),
  ]);

  const prefCard = card([
    el('h2', { text: 'Preferencias' }),
    formRow([
      formGroup('Tema', themeSel),
      formGroup('Unidad de distancia', distanceSel),
    ]),
    formRow([
      formGroup('Moneda', currencySel),
      formGroup('Formato de fecha', dateSel),
    ]),
    formGroup('Vehículo por defecto', defaultVehicleSel),
  ], { className: 'card--spaced' });
  container.appendChild(prefCard);

  const prefFields = {
    theme: themeSel,
    distanceUnit: distanceSel,
    currency: currencySel,
    dateFormat: dateSel,
    defaultVehicle: defaultVehicleSel,
  };

  Object.entries(prefFields).forEach(([k, field]) => {
    const cur = preferences[`get${k.charAt(0).toUpperCase()}${k.slice(1)}`]();
    field.value = cur == null ? '' : String(cur);
    field.addEventListener('change', () => {
      const val = k === 'defaultVehicle' ? (field.value ? Number(field.value) : null) : field.value;
      preferences[`set${k.charAt(0).toUpperCase()}${k.slice(1)}`](val);
      if (k === 'theme') applyTheme();
      showToast('Preferencia guardada', 'success');
    });
  });

  const actions = buttonBar([
    actionButton('Exportar respaldo', { variant: 'primary', dataset: { export: '' } }),
    actionButton('Importar respaldo', { dataset: { import: '' } }),
    actionButton('Ver uso de almacenamiento', { dataset: { estimate: '' } }),
    actionButton('Evitar borrado automático', { dataset: { persist: '' } }),
    actionButton('Eliminar todos los datos', { variant: 'danger', dataset: { clear: '' } }),
  ], { className: 'settings-actions' });
  const storageInfo = el('p', { class: 'text-muted settings-actions__hint', id: 'storage-info' });

  const backupCard = card([
    el('h2', { text: 'Respaldo y almacenamiento' }),
    actions,
    storageInfo,
  ], { className: 'card--spaced' });
  container.appendChild(backupCard);

  actions.querySelector('[data-export]').addEventListener('click', async () => {
    try {
      const data = await exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ohmycar-respaldo-${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Respaldo exportado', 'success');
    }
    catch (err) { showToast(userError(err), 'error'); }
  });

  actions.querySelector('[data-import]').addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const obj = JSON.parse(text);
        const { counts } = validateBackup(obj);
        const ok = await confirmDialog({
          title: 'Importar respaldo',
          message: `Se reemplazarán los datos actuales con ${counts.vehicles} vehículos, ${counts.services} servicios, ${counts.parts} repuestos y ${counts.fuelLogs} cargas. ¿Continuar?`,
          confirmText: 'Importar', danger: true,
        });
        if (!ok) return;
        await importBackup(text, true);
        showToast('Respaldo importado', 'success');
        window.location.hash = '#dashboard';
        location.reload();
      } catch (err) { showToast(userError(err), 'error'); }
    });
    input.click();
  });

  actions.querySelector('[data-estimate]').addEventListener('click', async () => {
    if (navigator.storage && navigator.storage.estimate) {
      try {
        const est = await navigator.storage.estimate();
        const used = (est.usage / 1024 / 1024).toFixed(2);
        const quota = (est.quota / 1024 / 1024).toFixed(0);
        storageInfo.textContent = `Estás usando ${used} MB de ${quota} MB disponibles.`;
      } catch (err) {
        storageInfo.textContent = 'No se pudo consultar el uso de almacenamiento.';
      }
    } else {
      storageInfo.textContent = 'No se pudo consultar el almacenamiento en este navegador.';
    }
  });

  actions.querySelector('[data-persist]').addEventListener('click', async () => {
    if (navigator.storage && navigator.storage.persist) {
      try {
        const granted = await navigator.storage.persist();
        showToast(
          granted
            ? 'Listo: tus datos quedaron protegidos contra el borrado automático.'
            : 'El navegador no concedió la protección. Tus datos podrían borrarse si falta espacio.',
          granted ? 'success' : 'error'
        );
      } catch (err) {
        showToast('No se pudo activar la protección de datos.', 'error');
      }
    } else {
      showToast('Este navegador no permite proteger los datos de forma explícita.', 'error');
    }
  });

  actions.querySelector('[data-clear]').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Eliminar todos los datos',
      message: 'Se eliminarán todos los vehículos, servicios, repuestos y cargas. Esta acción no se puede deshacer. Escribe ELIMINAR para confirmar.',
      confirmText: 'Eliminar todo', danger: true, requireText: 'ELIMINAR',
    });
    if (!ok) return;
    try {
      await clearAll();
      clearAllPrefs();
      showToast('Datos eliminados', 'success');
      location.hash = '#dashboard';
      location.reload();
    }
    catch (err) { showToast(userError(err), 'error'); }
  });

  return () => {};
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', preferences.getTheme());
}
