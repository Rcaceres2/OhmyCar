const CACHE_NAME = 'ohmycar-v23';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/variables.css',
  './css/styles.css',
  './vendedor/chart.umd.js',
  './assets/icon.jpg',
  './assets/icon-180.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/vehicles/logo.jpg',
  './assets/vehicles/sedan.svg',
  './assets/vehicles/hatchback.svg',
  './assets/vehicles/suv.svg',
  './assets/vehicles/pickup.svg',
  './assets/vehicles/van.svg',
  './assets/vehicles/motorcycle.svg',
  './assets/vehicles/sport.svg',
  './js/app.js',
  './js/router.js',
  './js/common/ChartCard.js',
  './js/common/ConfirmDialog.js',
  './js/common/EmptyState.js',
  './js/common/ErrorState.js',
  './js/common/FilterBar.js',
  './js/common/form.js',
  './js/common/InstallPrompt.js',
  './js/common/LoadingState.js',
  './js/common/Modal.js',
  './js/common/OfflineBanner.js',
  './js/common/PartFormModal.js',
  './js/common/Toast.js',
  './js/common/ui.js',
  './js/common/UpdateToast.js',
  './js/core/backup.js',
  './js/core/db.js',
  './js/core/preferences.js',
  './js/core/storage.js',
  './js/core/repositories/fuelLogsRepo.js',
  './js/core/repositories/partsRepo.js',
  './js/core/repositories/servicesRepo.js',
  './js/core/repositories/vehiclesRepo.js',
  './js/core/validation/validators.js',
  './js/data/catalog.js',
  './js/data/vehicleImages.js',
  './js/domain/chartData.js',
  './js/domain/dashboard.js',
  './js/domain/fuelEfficiency.js',
  './js/domain/odometer.js',
  './js/domain/period.js',
  './js/domain/serviceTotals.js',
  './js/domain/vehicleModel.js',
  './js/modules/dashboard/dashboardController.js',
  './js/modules/dashboard/dashboardView.js',
  './js/modules/fuel/fuelFormModal.js',
  './js/modules/fuel/fuelView.js',
  './js/modules/history/historyView.js',
  './js/modules/parts/partDetailView.js',
  './js/modules/parts/partsView.js',
  './js/modules/services/serviceDetailView.js',
  './js/modules/services/serviceFormFields.js',
  './js/modules/services/serviceFormView.js',
  './js/modules/services/serviceView.js',
  './js/modules/settings/settingsView.js',
  './js/modules/vehicles/vehicleDetailView.js',
  './js/modules/vehicles/vehicleFormModal.js',
  './js/modules/vehicles/vehicleView.js',
  './js/utils/dates.js',
  './js/utils/format.js',
  './js/utils/dom.js',
  './js/utils/errors.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const copy = response.clone();
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', copy);
        }
        return response;
      } catch {
        return (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
    }
    return response;
  })());
});
