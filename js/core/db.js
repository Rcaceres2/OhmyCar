const DB_NAME = 'ohmycar';
const DB_VERSION = 1;

let dbInstance = null;

export function openDB() {
  if (dbInstance) return Promise.resolve(dbInstance);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      
      if (!db.objectStoreNames.contains('vehicles')) {
        const s = db.createObjectStore('vehicles', { keyPath: 'id', autoIncrement: true });
        s.createIndex('alias', 'alias');
        s.createIndex('type', 'type');
        s.createIndex('fuelType', 'fuelType');
        s.createIndex('active', 'active');
      }
      
      if (!db.objectStoreNames.contains('services')) {
        const s = db.createObjectStore('services', { keyPath: 'id', autoIncrement: true });
        s.createIndex('vehicleId', 'vehicleId');
        s.createIndex('date', 'date');
        s.createIndex('type', 'type');
        s.createIndex('category', 'category');
        s.createIndex('status', 'status');
        s.createIndex('partIds', 'partIds', { multiEntry: true });
      }
      
      if (!db.objectStoreNames.contains('parts')) {
        const s = db.createObjectStore('parts', { keyPath: 'id', autoIncrement: true });
        s.createIndex('vehicleId', 'vehicleId');
        s.createIndex('date', 'date');
        s.createIndex('category', 'category');
      }
      
      if (!db.objectStoreNames.contains('fuelLogs')) {
        const s = db.createObjectStore('fuelLogs', { keyPath: 'id', autoIncrement: true });
        s.createIndex('vehicleId', 'vehicleId');
        s.createIndex('date', 'date');
        s.createIndex('fullTank', 'fullTank');
      }
    };
    
    req.onblocked = () => {
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        const EventCtor = window.CustomEvent || CustomEvent;
        window.dispatchEvent(new EventCtor('ohm:db-blocked'));
      }
    };

    req.onsuccess = () => {
      dbInstance = req.result;
      dbInstance.onversionchange = () => {
        dbInstance.close();
        dbInstance = null;
      };
      resolve(dbInstance);
    };
    
    req.onerror = () => reject(req.error);
  });
}

function tx(storeName, mode = 'readonly') {
  return openDB().then((db) => db.transaction(storeName, mode).objectStore(storeName));
}

function wrapRequest(req, fallback) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      const err = req.error;
      if (err && err.name === 'QuotaExceededError') {
        reject(new Error('No hay espacio para guardar. Exporta un respaldo desde Ajustes y elimina registros antiguos.'));
      } else {
        console.warn('Error de IndexedDB:', err);
        reject(new Error(fallback));
      }
    };
  });
}

export async function getAll(storeName) {
  const store = await tx(storeName);
  return wrapRequest(store.getAll(), 'No se pudieron cargar los datos.');
}

export async function getById(storeName, id) {
  const store = await tx(storeName);
  return wrapRequest(store.get(Number(id)), 'No se pudo cargar el registro.');
}

export async function add(storeName, record) {
  const store = await tx(storeName, 'readwrite');
  const now = new Date().toISOString();
  const data = { ...record, createdAt: now, updatedAt: now };
  delete data.id;
  return wrapRequest(store.add(data), 'No se pudo guardar el registro.');
}

export async function put(storeName, record) {
  const store = await tx(storeName, 'readwrite');
  const data = { ...record, updatedAt: new Date().toISOString() };
  return wrapRequest(store.put(data), 'No se pudo guardar el registro.');
}

export async function remove(storeName, id) {
  const store = await tx(storeName, 'readwrite');
  return wrapRequest(store.delete(Number(id)), 'No se pudo eliminar el registro.');
}

export async function clearAll() {
  const db = await openDB();
  const stores = ['vehicles', 'services', 'parts', 'fuelLogs'];
  const transaction = db.transaction(stores, 'readwrite');
  return new Promise((resolve, reject) => {
    stores.forEach((name) => transaction.objectStore(name).clear());
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(new Error('No se pudieron eliminar los datos.'));
  });
}

export async function runTransaction(stores, mode, fn) {
  const db = await openDB();
  const transaction = db.transaction(stores, mode);
  const storeMap = {};
  stores.forEach((name) => { storeMap[name] = transaction.objectStore(name); });

  return new Promise((resolve, reject) => {
    let failure = null;
    let settled = false;

    const fail = (err) => {
      if (settled) return;
      failure = err instanceof Error ? err : new Error(String(err));
      try { transaction.abort(); } catch { }
      settled = true;
      reject(failure);
    };

    const guard = (handler) => (event) => {
      if (settled) return;
      try {
        handler(event);
      } catch (err) {
        fail(err);
      }
    };

    let result;
    try {
      result = fn(storeMap, transaction, { fail, guard });
    } catch (err) {
      fail(err);
    }

    transaction.oncomplete = () => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    transaction.onerror = () => {
      if (settled) return;
      settled = true;
      reject(failure || new Error('No se pudieron guardar los cambios.'));
    };
    transaction.onabort = () => {
      if (settled) return;
      settled = true;
      reject(failure || new Error('No se pudieron guardar los cambios.'));
    };
  });
}
