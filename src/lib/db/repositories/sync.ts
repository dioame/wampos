import type { SqliteDb } from "../client";
import type { SyncQueueItem } from "../types";

export function getSyncStats(db: SqliteDb) {
  const pending =
    (db.selectValue<number>(
      `SELECT COUNT(*) FROM sync_queue WHERE status = 'pending'`,
    ) as number) ?? 0;
  const failed =
    (db.selectValue<number>(
      `SELECT COUNT(*) FROM sync_queue WHERE status = 'failed'`,
    ) as number) ?? 0;
  const synced =
    (db.selectValue<number>(
      `SELECT COUNT(*) FROM sync_queue WHERE status = 'synced'`,
    ) as number) ?? 0;
  return { pending, failed, synced, total: pending + failed + synced };
}

export function getPendingSyncItems(db: SqliteDb, limit = 20): SyncQueueItem[] {
  return db.selectObjects<SyncQueueItem>(
    `SELECT * FROM sync_queue WHERE status IN ('pending', 'failed') ORDER BY created_at ASC LIMIT ?`,
    [limit],
  );
}

/** Placeholder for future API sync — marks items synced locally for demo. */
export async function mockSyncPending(db: SqliteDb): Promise<number> {
  const items = getPendingSyncItems(db, 100);
  const now = new Date().toISOString();
  for (const item of items) {
    db.exec({
      sql: `UPDATE sync_queue SET status = 'synced', updated_at = ? WHERE id = ?`,
      bind: [now, item.id],
    });
    if (item.entity_type === "sale") {
      db.exec({
        sql: `UPDATE sales SET synced = 1 WHERE id = ?`,
        bind: [item.entity_id],
      });
    }
  }
  return items.length;
}
