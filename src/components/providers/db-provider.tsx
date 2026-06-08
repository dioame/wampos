"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { getDatabase, type SqliteDb } from "@/lib/db/client";
import { Loader2 } from "lucide-react";

const DbContext = createContext<{
  db: SqliteDb | null;
  ready: boolean;
  error: string | null;
}>({ db: null, ready: false, error: null });

export function DbProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<SqliteDb | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getDatabase()
      .then((database) => {
        if (!cancelled) {
          setDb(database);
          setReady(true);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Database failed to load");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-red-50 p-6">
        <div className="max-w-md rounded-lg border border-red-200 bg-white p-6 text-center shadow">
          <h2 className="text-lg font-semibold text-red-800">Database Error</h2>
          <p className="mt-2 text-sm text-red-600">{error}</p>
          <p className="mt-4 text-xs text-slate-500">
            Use a Chromium browser with OPFS support (Chrome, Edge).
          </p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-emerald-950 text-emerald-50">
        <Loader2 className="h-10 w-10 animate-spin" />
        <p className="text-sm font-medium">Loading offline database…</p>
      </div>
    );
  }

  return (
    <DbContext.Provider value={{ db, ready, error }}>{children}</DbContext.Provider>
  );
}

export function useDb() {
  const ctx = useContext(DbContext);
  if (!ctx.db) throw new Error("Database not ready");
  return ctx.db;
}

export function useDbOptional() {
  return useContext(DbContext);
}
