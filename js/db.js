// Envoltorio mínimo de IndexedDB. Todo queda en el dispositivo.

const DB_NAME = 'pictohabla';
const DB_VERSION = 1;
export const STORES = ['settings', 'words', 'media', 'history', 'exercises'];

let dbPromise;

function open() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const name of STORES) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, name === 'history' ? { autoIncrement: true } : undefined);
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(store, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}

export const dbGet = (store, key) => run(store, 'readonly', (s) => s.get(key));
export const dbGetAll = (store) => run(store, 'readonly', (s) => s.getAll());
export const dbPut = (store, value, key) => run(store, 'readwrite', (s) => s.put(value, key));
export const dbDelete = (store, key) => run(store, 'readwrite', (s) => s.delete(key));
export const dbKeys = (store) => run(store, 'readonly', (s) => s.getAllKeys());
