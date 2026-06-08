/** IndexedDB backup when localStorage is blocked (e.g. strict private mode). */

const DB_NAME = "wampos-idb";
const STORE = "sqlite";
const KEY = "main";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onerror = () => reject(req.error);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
  });
}

export async function loadDatabaseBytes(): Promise<Uint8Array | null> {
  if (typeof indexedDB === "undefined") return null;
  const idb = await openDb();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(STORE, "readonly");
    const get = tx.objectStore(STORE).get(KEY);
    get.onsuccess = () => {
      const v = get.result;
      if (v instanceof ArrayBuffer) resolve(new Uint8Array(v));
      else if (v instanceof Uint8Array) resolve(v);
      else resolve(null);
    };
    get.onerror = () => reject(get.error);
    tx.oncomplete = () => idb.close();
  });
}

export async function saveDatabaseBytes(data: Uint8Array): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const idb = await openDb();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), KEY);
    tx.oncomplete = () => {
      idb.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}
