export type StorageBackend = "opfs" | "local" | "indexeddb" | "memory";

let backend: StorageBackend = "memory";

export function setStorageBackend(mode: StorageBackend) {
  backend = mode;
}

export function getStorageBackend(): StorageBackend {
  return backend;
}
