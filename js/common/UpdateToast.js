import { showToast } from './Toast.js';

export function initUpdateToast() {
  if (typeof navigator === 'undefined' || !navigator.serviceWorker?.register) {
    return () => {};
  }

  let disposed = false;
  const cleanups = [];

  navigator.serviceWorker.register('./sw.js').then((registration) => {
    if (disposed) return;

    const onUpdateFound = () => {
      const newWorker = registration.installing;
      if (!newWorker) return;

      const onStateChange = () => {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          showToast('Hay una versión nueva de OhMyCar. Recarga para actualizarla.', 'info', 10000);
        }
      };

      newWorker.addEventListener('statechange', onStateChange);
      cleanups.push(() => newWorker.removeEventListener('statechange', onStateChange));
    };

    registration.addEventListener('updatefound', onUpdateFound);
    cleanups.push(() => registration.removeEventListener('updatefound', onUpdateFound));
  }).catch((err) => {
    console.warn('Error al registrar el Service Worker:', err);
  });

  return () => {
    disposed = true;
    cleanups.splice(0).forEach((fn) => {
      try { fn(); } catch { }
    });
  };
}
