"use client";

import { SCHEMA_SQL } from "./schema";
import { seedDatabase } from "./seed";

export type SqliteDb = {
  exec: (opts: { sql: string; bind?: unknown[]; returnValue?: string }) => void;
  selectObjects: <T>(sql: string, bind?: unknown[]) => T[];
  selectValue: <T>(sql: string, bind?: unknown[]) => T | undefined;
  pointer?: unknown;
};

type SqliteWasm = {
  allocFromTypedArray: (data: Uint8Array) => number;
};

type Sqlite3Module = {
  wasm: SqliteWasm;
  capi: {
    sqlite3_js_db_export: (dbPtr: unknown, schema?: number) => Uint8Array;
    sqlite3_deserialize: (
      db: unknown,
      schema: string,
      data: number,
      dbSize: number,
      bufferSize: number,
      flags: number,
    ) => number;
    SQLITE_DESERIALIZE_FREEONCLOSE: number;
    SQLITE_DESERIALIZE_RESIZEABLE: number;
  };
  oo1: {
    OpfsDb?: new (filename: string) => SqliteDb;
    JsStorageDb?: new (storageOrOpts?: string | { filename?: string; flags?: string }, flags?: string) => SqliteDb;
    DB: new (filename: string, flags?: string, vfs?: string) => SqliteDb;
  };
};

export type { StorageBackend } from "./storage-state";
import { setStorageBackend, getStorageBackend } from "./storage-state";

export { getStorageBackend };

let dbPromise: Promise<SqliteDb> | null = null;
let sqlite3Ref: Sqlite3Module | null = null;

function exportDbBytes(db: SqliteDb): Uint8Array | null {
  if (!db.pointer || !sqlite3Ref) return null;
  return sqlite3Ref.capi.sqlite3_js_db_export(db.pointer);
}

function wrapDbWithIdbSave(db: SqliteDb): SqliteDb {
  const persist = () => {
    const bytes = exportDbBytes(db);
    if (bytes?.byteLength) {
      void import("./idb-storage").then(({ saveDatabaseBytes }) => saveDatabaseBytes(bytes));
    }
  };

  return {
    exec: (opts) => {
      db.exec(opts);
      persist();
    },
    selectObjects: (sql, bind) => db.selectObjects(sql, bind),
    selectValue: (sql, bind) => db.selectValue(sql, bind),
    pointer: db.pointer,
  };
}

async function openIndexedDbBacked(sqlite3: Sqlite3Module): Promise<SqliteDb> {
  const { loadDatabaseBytes, saveDatabaseBytes } = await import("./idb-storage");
  const existing = await loadDatabaseBytes();
  const db = new sqlite3.oo1.DB(":memory:", "c");

  if (existing && existing.byteLength > 16) {
    const pData = sqlite3.wasm.allocFromTypedArray(existing);
    const flags =
      sqlite3.capi.SQLITE_DESERIALIZE_FREEONCLOSE |
      sqlite3.capi.SQLITE_DESERIALIZE_RESIZEABLE;
    const rc = sqlite3.capi.sqlite3_deserialize(
      db.pointer,
      "main",
      pData,
      existing.byteLength,
      existing.byteLength,
      flags,
    );
    if (rc === 0) return wrapDbWithIdbSave(db);
  }

  db.exec({ sql: SCHEMA_SQL });
  await seedDatabase(db);
  const bytes = exportDbBytes(db);
  if (bytes) await saveDatabaseBytes(bytes);
  return wrapDbWithIdbSave(db);
}

async function createDatabase(): Promise<SqliteDb> {
  const sqlite3InitModule = (await import("@sqlite.org/sqlite-wasm")).default;
  const sqlite3 = (await sqlite3InitModule()) as Sqlite3Module;
  sqlite3Ref = sqlite3;

  const { requestPersistentStorage, flushDatabase, registerDbExporter } = await import("./persist");
  registerDbExporter(exportDbBytes);
  await requestPersistentStorage();

  let db: SqliteDb | null = null;
  let needsSchema = true;

  if (sqlite3.oo1.OpfsDb) {
    try {
      db = new sqlite3.oo1.OpfsDb("/wampos-offline.sqlite3");
      setStorageBackend("opfs");
    } catch {
      /* next backend */
    }
  }

  if (!db && sqlite3.oo1.JsStorageDb) {
    try {
      db = new sqlite3.oo1.JsStorageDb("local", "c");
      setStorageBackend("local");
    } catch {
      try {
        db = new sqlite3.oo1.JsStorageDb({ filename: "local", flags: "c" });
        setStorageBackend("local");
      } catch {
        /* next backend */
      }
    }
  }

  if (!db) {
    try {
      db = new sqlite3.oo1.DB(":localStorage:", "c");
      setStorageBackend("local");
    } catch {
      /* next backend */
    }
  }

  if (!db) {
    try {
      db = await openIndexedDbBacked(sqlite3);
      setStorageBackend("indexeddb");
      needsSchema = false;
    } catch {
      /* next backend */
    }
  }

  if (!db) {
    db = new sqlite3.oo1.DB(":memory:", "c");
    setStorageBackend("memory");
    console.warn("[WamPOS] Persistent storage unavailable; data may not survive reload.");
  }

  if (needsSchema) {
    db.exec({ sql: SCHEMA_SQL });
    await seedDatabase(db);
  }

  await flushDatabase(db);
  return db;
}

export function getDatabase(): Promise<SqliteDb> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Database is only available in the browser"));
  }
  if (!dbPromise) {
    dbPromise = createDatabase();
  }
  return dbPromise;
}

export async function resetDatabase() {
  const db = await getDatabase();
  db.exec({ sql: "DELETE FROM sync_queue" });
  db.exec({ sql: "DELETE FROM payments" });
  db.exec({ sql: "DELETE FROM sale_items" });
  db.exec({ sql: "DELETE FROM sales" });
  db.exec({ sql: "DELETE FROM products" });
  db.exec({ sql: "DELETE FROM settings" });
  dbPromise = null;
  return createDatabase();
}
