"use client";

import { useEffect, useState } from "react";
import { Cloud, CloudOff, RefreshCw } from "lucide-react";
import { useDb } from "@/components/providers/db-provider";
import { getSyncStats, mockSyncPending } from "@/lib/db/repositories/sync";
import { cn } from "@/lib/utils";

export function SyncStatus({ className }: { className?: string }) {
  const db = useDb();
  const [online, setOnline] = useState(true);
  const [stats, setStats] = useState({ pending: 0, failed: 0, synced: 0 });
  const [syncing, setSyncing] = useState(false);

  const refresh = () => setStats(getSyncStats(db));

  useEffect(() => {
    refresh();
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [db]);

  const handleSync = async () => {
    if (!online) return;
    setSyncing(true);
    try {
      await mockSyncPending(db);
      refresh();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {online ? (
        <Cloud className="h-3.5 w-3.5 text-emerald-600" />
      ) : (
        <CloudOff className="h-3.5 w-3.5 text-amber-600" />
      )}
      <span
        className={cn(
          "rounded px-1.5 py-0.5 text-[10px] font-medium",
          online ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800",
        )}
      >
        {online ? "Online" : "Offline"}
      </span>
      {stats.pending > 0 && (
        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
          {stats.pending} pending
        </span>
      )}
      {stats.pending > 0 && online && (
        <button
          type="button"
          onClick={handleSync}
          disabled={syncing}
          className="flex h-6 items-center gap-0.5 rounded px-1.5 text-[10px] text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
        >
          <RefreshCw className={cn("h-3 w-3", syncing && "animate-spin")} />
          Sync
        </button>
      )}
    </div>
  );
}
