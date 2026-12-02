const IMAGE_BY_TYPE = {
  'Sedán': 'sedan.svg', 'Hatchback': 'hatchback.svg', 'SUV': 'suv.svg',
  'Camioneta': 'pickup.svg', 'Van': 'van.svg', 'Motocicleta': 'motorcycle.svg', 'Deportivo': 'sport.svg',
};

const field = (labelText, control, opts = {}) => formGroup(labelText, control, { error: true, ...opts });

export async function vehicleView(container, param) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando vehículos…'));
  let vehicles = [];
  let filterBar = null;
  let currentModal = null;
  const filters = { type: '', fuelType: '', active: '', q: '' };

  async function reload() {
    try {
      vehicles = await vehiclesRepo.getAll();
      render();
    } catch (err) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Error', text: userError(err), onRetry: reload }));
    }
  }

  function render() {
    container.replaceChildren();
    const addBtn = actionButton('+ Agregar vehículo', {
      variant: 'primary',
      onClick: () => openVehicleForm(null),
    });
    container.appendChild(pageHeader('Vehículos', addBtn));

    filterBar = new FilterBar({
      fields: [
        { name: 'type', label: 'Tipo', type: 'select', options: VEHICLE_TYPES.map((t) => ({ value: t, label: t })) },
        { name: 'fuelType', label: 'Combustible', type: 'select', options: FUEL_TYPES.map((t) => ({ value: t, label: t })) },
        { name: 'active', label: 'Estado', type: 'select', options: [{ value: 'true', label: 'Activos' }, { value: 'false', label: 'Archivados' }] },
        { name: 'q', label: 'Buscar', type: 'text', placeholder: 'Alias, marca, modelo o placa' },
      ],
      onChange: (values) => { Object.assign(filters, values); renderList(); },
    });
    filterBar.values = { ...filters };
    container.appendChild(filterBar.render());

    container.appendChild(contentSlot({ id: 'vehicles-list' }));
    renderList();
  }

  function renderList() {
    const wrap = document.getElementById('vehicles-list');
    if (!wrap) return;
    wrap.replaceChildren();
    const q = (filters.q || '').toLowerCase();
    const filtered = vehicles.filter((v) => {
      if (filters.type && v.type !== filters.type) return false;
      if (filters.fuelType && v.fuelType !== filters.fuelType) return false;
      if (filters.active === 'true' && !v.active) return false;
      if (filters.active === 'false' && v.active) return false;
      if (q && !`${v.alias} ${v.brand} ${v.model} ${v.plate || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (filtered.length === 0) {
      wrap.appendChild(emptyState({ icon: '🚗', title: 'Sin vehículos', text: 'No hay vehículos que coincidan con los filtros.', actionLabel: 'Agregar vehículo', onAction: () => openVehicleForm(null) }));
      return;
    }

    const grid = cardGrid(filtered.map((v) => vehicleCard({
      image: `./assets/vehicles/${IMAGE_BY_TYPE[v.type] || 'sedan.svg'}`,
      alt: v.type,
      title: v.alias,
      archived: !v.active,
      brand: v.brand,
      model: v.model,
      year: v.year,
      type: v.type,
      fuelType: v.fuelType,
      odometer: formatDistance(v.odometer),
      actions: [
        actionButton('Ver', { size: 'sm', onClick: () => { location.hash = `#vehicle/${v.id}`; } }),
        actionButton('Editar', { size: 'sm', onClick: () => openVehicleForm(v) }),
        actionButton(v.active ? 'Archivar' : 'Reactivar', { size: 'sm', onClick: () => toggleArchive(v) }),
        actionButton('Eliminar', { variant: 'danger', size: 'sm', onClick: () => deleteVehicle(v) }),
      ],
    })));
    wrap.appendChild(grid);
  }

  async function toggleArchive(v) {
    try {
      await vehiclesRepo.archive(v.id, !v.active);
      if (v.active && String(prefs.getDefaultVehicle()) === String(v.id)) {
        prefs.setDefaultVehicle(null);
      }
      showToast(v.active ? 'Vehículo archivado' : 'Vehículo reactivado', 'success');
      await reload();
    } catch (err) { showToast(userError(err), 'error'); }
  }

  async function deleteVehicle(v) {
    const ok = await confirmDialog({
      title: 'Eliminar vehículo',
      message: `Se eliminará "${v.alias}" junto con todos sus servicios, repuestos y cargas. Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar', danger: true,
    });
    if (!ok) return;
    try {
      await vehiclesRepo.deleteCascade(v.id);
      if (String(prefs.getDefaultVehicle()) === String(v.id)) {
        prefs.setDefaultVehicle(null);
      }
      showToast('Vehículo eliminado', 'success');
      await reload();
    } catch (err) { showToast(userError(err), 'error'); }
  }

  function openVehicleForm(vehicle) {
    const isEdit = !!vehicle;
    if (currentModal) currentModal.destroy();
    const modal = new Modal({ title: isEdit ? 'Editar vehículo' : 'Nuevo vehículo' });
    currentModal = modal;
    modal.open();
    const body = modal.getBody();
    const v = vehicle || { alias: '', brand: '', model: '', year: new Date().getFullYear(), plate: '', type: 'Sedán', fuelType: 'Gasolina', odometer: 0, notes: '', active: true };

    const brandSel = el('select', { name: 'brand' }, [
      el('option', { value: '', text: 'Selecciona una marca' }),
      ...VEHICLE_CATALOG.map((item) => el('option', { value: item.brand, text: item.brand })),
      el('option', { value: '__custom__', text: 'Otra marca…' }),
    ]);
    const brandCustom = el('input', {
      name: 'brandCustom', maxlength: 40, placeholder: 'Escribe la marca',
      'aria-label': 'Otra marca', hidden: true,
    });
    const modelSel = el('select', { name: 'model' }, [
      el('option', { value: '', text: 'Selecciona un modelo' }),
    ]);
    const modelCustom = el('input', {
      name: 'modelCustom', maxlength: 40, placeholder: 'Escribe el modelo',
      'aria-label': 'Otro modelo', hidden: true,
    });

    const typeSel = el('select', { name: 'type' },
      VEHICLE_TYPES.map((t) => el('option', { value: t, text: t })));
    typeSel.value = v.type;
    const fuelTypeSel = el('select', { name: 'fuelType' },
      FUEL_TYPES.map((t) => el('option', { value: t, text: t })));
    fuelTypeSel.value = v.fuelType;

    const form = el('form', { id: 'vehicle-form', noValidate: true }, [
      formRow([
        field('Alias', el('input', { name: 'alias', maxlength: 40, value: v.alias })),
        field('Placa (opcional)', el('input', {
          name: 'plate', maxlength: 16, placeholder: 'AB-123-CD', value: v.plate || '',
        })),
      ]),
      formRow([
        field('Marca', [brandSel, brandCustom]),
        field('Modelo', [modelSel, modelCustom]),
      ]),
      formRow([
        field('Año', el('input', { name: 'year', type: 'number', min: 1950, value: v.year })),
        field(`Odómetro (${distanceUnitLabel()})`, el('input', {
          name: 'odometer', type: 'number', min: 0, step: 'any',
          value: Math.round(toDisplayDistance(v.odometer) * 100) / 100,
        })),
      ]),
      formRow([
        field('Tipo', typeSel),
        field('Combustible', fuelTypeSel),
      ]),
      formGroup('Notas (opcional)', el('textarea', { name: 'notes', value: v.notes || '' })),
    ]);
    body.replaceChildren(form);

    form.odometer.dataset.initial = form.odometer.value;

    const findBrandName = (brand) => {
      const match = VEHICLE_CATALOG.find((item) => item.brand.toLowerCase() === String(brand || '').toLowerCase());
      return match ? match.brand : '';
    };

    function syncFieldModes() {
      const customBrand = brandSel.value === '__custom__';
      brandCustom.hidden = !customBrand;
      modelSel.hidden = customBrand;
      modelSel.disabled = !brandSel.value;
      modelCustom.hidden = customBrand ? false : modelSel.value !== '__custom__';
    }
