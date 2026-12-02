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
