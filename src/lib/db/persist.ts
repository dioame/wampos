import type { SqliteDb } from "./client";
import { getStorageBackend } from "./storage-state";

let exportDb: ((db: SqliteDb) => Uint8Array | null) | null = null;

export function registerDbExporter(fn: (db: SqliteDb) => Uint8Array | null) {
  exportDb = fn;
}

/** Flush WAL (OPFS) or snapshot to IndexedDB when that backend is active. */
export async function flushDatabase(db: SqliteDb) {
  try {
    db.exec({ sql: "PRAGMA wal_checkpoint(TRUNCATE)" });
  } catch {
    /* kvvfs has no WAL */
  }

  if (getStorageBackend() === "indexeddb" && exportDb) {
    const bytes = exportDb(db);
    if (bytes?.byteLength) {
      const { saveDatabaseBytes } = await import("./idb-storage");
      await saveDatabaseBytes(bytes);
    }
  }
}

export function notifySaleCompleted() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("wampos:sale-completed"));
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) {
    return false;
  }
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
