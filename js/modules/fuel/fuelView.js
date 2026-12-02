export async function fuelView(container) {
  container.replaceChildren();
  container.appendChild(loadingState('Cargando combustible…'));
  let fuelLogs = [], vehicles = [], services = [];
  let filterVehicle = '';
  let currentModal = null;

  async function reload() {
    try {
      [fuelLogs, vehicles, services] = await Promise.all([
        fuelLogsRepo.getAll(), vehiclesRepo.getAll(), servicesRepo.getAll(),
      ]);
      render();
    } catch (err) {
      container.replaceChildren();
      container.appendChild(errorState({ title: 'Error', text: userError(err), onRetry: reload }));
    }
  }

  function render() {
    container.replaceChildren();
    const addBtn = actionButton('+ Nueva carga', { variant: 'primary', onClick: () => openForm(null) });
    container.appendChild(pageHeader('Combustible', addBtn));

    const vehicleSel = el('select', { id: 'fuel-vehicle' }, [
      el('option', { value: '', text: 'Todos' }),
      ...vehicles.map((v) => el('option', { value: String(v.id), text: v.alias })),
    ]);
    vehicleSel.value = filterVehicle;
    vehicleSel.addEventListener('change', (e) => { filterVehicle = e.target.value; renderList(); });
    container.appendChild(filterBarEl([
      formGroup('Vehículo', vehicleSel),
    ]));

    container.appendChild(contentSlot({ id: 'fuel-list' }));
    renderList();
  }

  function renderList() {
    const wrap = document.getElementById('fuel-list');
    if (!wrap) return;
    wrap.replaceChildren();
    const filtered = fuelLogs.filter((f) => !filterVehicle || String(f.vehicleId) === String(filterVehicle));
    const withEff = computeEfficiency(filtered);

    const totalLiters = filtered.reduce((a, f) => a + (Number(f.liters) || 0), 0);
    const totalCost = filtered.reduce((a, f) => a + (Number(f.totalCost) || 0), 0);
    const effs = withEff.filter((f) => f.efficiency != null).map((f) => f.efficiency);
    const avgEff = effs.length ? effs.reduce((a, b) => a + b, 0) / effs.length : null;

    wrap.appendChild(statsGrid([
      statCard('Litros', formatNumber(totalLiters)),
      statCard('Costo', formatCurrency(totalCost)),
      statCard('Rendimiento promedio', avgEff == null ? '—' : formatEfficiency(avgEff)),
    ]));

    if (filtered.length === 0) {
      wrap.appendChild(emptyState({ icon: '⛽', title: 'Sin cargas', text: 'Registra tu primera carga de combustible.', actionLabel: 'Nueva carga', onAction: () => openForm(null) }));
      return;
    }
    const sorted = [...withEff].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    wrap.appendChild(list(sorted.map((f) => {
      const v = vehicles.find((x) => x.id === f.vehicleId);
      return listItem({
        title: `${formatDate(f.date)} — ${v ? v.alias : 'Vehículo'}${f.fullTank ? ' ⛽' : ''}`,
        meta: `${formatNumber(f.liters)} L · ${formatCurrency(f.totalCost)} · ${formatDistance(f.odometer)}${f.efficiency != null ? ' · ' + formatEfficiency(f.efficiency) : ' · —'}${f.station ? ' · ' + f.station : ''}`,
        actions: [
          actionButton('Editar', { size: 'sm', onClick: () => openForm(f) }),
          actionButton('Eliminar', { variant: 'danger', size: 'sm', onClick: () => del(f) }),
        ],
      });
    })));
  }

  function openForm(f) {
    const isEdit = !!f;
    const selectable = vehicles.filter((x) => x.active || (f && x.id === f.vehicleId));
    if (selectable.length === 0) {
      showToast(vehicles.length === 0 ? 'Agrega un vehículo primero.' : 'No hay vehículos activos.', 'error');
      return;
    }
    if (currentModal) { currentModal.destroy(); currentModal = null; }
    const modal = new Modal({ title: isEdit ? 'Editar carga' : 'Nueva carga' });
    currentModal = modal;
    modal.open();
    const body = modal.getBody();
    const preferred = selectable.find((x) => String(x.id) === String(prefs.getDefaultVehicle())) || selectable[0];
    const v = f || { vehicleId: preferred.id, date: localDateTimeInput(), odometer: preferred.odometer || 0, liters: 0, pricePerLiter: 0, totalCost: 0, station: '', fullTank: true, notes: '' };

    const vehicleSel = el('select', { name: 'vehicleId' },
      selectable.map((x) => el('option', { value: String(x.id), text: x.alias })));
    vehicleSel.value = String(v.vehicleId);

    const form = el('form', { id: 'fuel-form', noValidate: true }, [
      formRow([
        field('Vehículo', vehicleSel),
        field('Fecha y hora', el('input', { name: 'date', type: 'datetime-local', value: (v.date || '').slice(0, 16) })),
      ]),
      formRow([
        field(`Odómetro (${distanceUnitLabel()})`, el('input', {
          name: 'odometer', type: 'number', min: 0, step: 'any',
          value: Math.round(toDisplayDistance(v.odometer) * 100) / 100,
        })),
        field('Litros', el('input', { name: 'liters', type: 'number', step: '0.01', min: 0, value: v.liters })),
      ]),
      formRow([
        field('Precio por litro', el('input', { name: 'pricePerLiter', type: 'number', step: '0.01', min: 0, value: v.pricePerLiter })),
        formGroup('Costo total', el('input', { name: 'totalCost', type: 'number', step: '0.01', min: 0, value: v.totalCost }), { error: false }),
      ]),
      formRow([
        formGroup('Estación', el('input', { name: 'station', value: v.station || '' }), { error: false }),
        formGroup(null, el('label', {}, [
          el('input', { type: 'checkbox', name: 'fullTank', checked: !!v.fullTank }),
          ' Tanque lleno',
        ])),
      ]),
      field('Notas', el('textarea', { name: 'notes', value: v.notes || '' }), { error: false }),
    ]);
    body.replaceChildren(form);
