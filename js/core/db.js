const DB_NAME = 'ohmycar_db';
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

    req.onsuccess = () => {
      dbInstance = req.result;
      
      dbInstance.onversionchange = () => { 
        dbInstance.close(); 
        dbInstance = null; 
        alert('La base de datos se actualizó en otra pestaña. Por favor, recarga la página.');
      };
      
      dbInstance.onblocked = () => { 
        alert('Otra pestaña tiene una versión anterior abierta. Cierra las demás pestañas y recarga.');
      };
      
      resolve(dbInstance);
    };

    req.onerror = () => reject(req.error);
  });
}

export function wrapRequest(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      const err = req.error;
      if (err && err.name === 'QuotaExceededError') {
        reject(new Error('El almacenamiento del navegador está lleno. Exporta un respaldo y elimina registros antiguos.'));
      } else {
        reject(err);
      }
    };
  });
}

async function tx(storeName, mode = 'readonly') {
  const db = await openDB();
  return db.transaction(storeName, mode).objectStore(storeName);
}

export async function getAll(storeName) {
  const store = await tx(storeName);
  return wrapRequest(store.getAll());
}

export async function getById(storeName, id) {
  const store = await tx(storeName);
  return wrapRequest(store.get(Number(id)));
}

export async function add(storeName, record) {
  const store = await tx(storeName, 'readwrite');
  const now = new Date().toISOString();
  const data = { ...record, createdAt: now, updatedAt: now };
  delete data.id;
  return wrapRequest(store.add(data));
}

export async function put(storeName, record) {
  const store = await tx(storeName, 'readwrite');
  const data = { ...record, updatedAt: new Date().toISOString() };
  return wrapRequest(store.put(data));
}

export async function remove(storeName, id) {
  const store = await tx(storeName, 'readwrite');
  return wrapRequest(store.delete(Number(id)));
}

export async function clearAll() {
  const db = await openDB();
  const stores = ['vehicles', 'services', 'parts', 'fuelLogs'];
  const transaction = db.transaction(stores, 'readwrite');
  
  return new Promise((resolve, reject) => {
    stores.forEach((name) => transaction.objectStore(name).clear());
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function runTransaction(stores, mode, fn) {
  const db = await openDB();
  const transaction = db.transaction(stores, mode);
  const storeMap = {};
  
  stores.forEach((name) => { 
    storeMap[name] = transaction.objectStore(name); 
  });
  
  return new Promise((resolve, reject) => {
    let result;
    try { 
      result = fn(storeMap, transaction); 
    } catch (err) { 
      transaction.abort(); 
      return reject(err); 
    }
    
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error('Transacción abortada'));
  });
}

export async function importRawData(storeName, items) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    
    store.clear();
    
    items.forEach(item => {
      store.put(item); 
    });
    
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}