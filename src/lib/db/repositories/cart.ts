import type { SqliteDb } from "../client";
import type { CartLine } from "../types";

export interface CartDraft {
  lines: CartLine[];
  discountTotal: number;
  updatedAt: string;
}

function cartKey(cashierId: string) {
  return `cart_draft_${cashierId}`;
}

export function saveCartDraft(db: SqliteDb, cashierId: string, draft: Omit<CartDraft, "updatedAt">) {
  const payload: CartDraft = {
    ...draft,
    updatedAt: new Date().toISOString(),
  };
  db.exec({
    sql: `INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`,
    bind: [cartKey(cashierId), JSON.stringify(payload)],
  });
}

export function loadCartDraft(db: SqliteDb, cashierId: string): CartDraft | null {
  const raw = db.selectValue<string>(`SELECT value FROM settings WHERE key = ?`, [
    cartKey(cashierId),
  ]);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CartDraft;
  } catch {
    return null;
  }
}

export function clearCartDraft(db: SqliteDb, cashierId: string) {
  db.exec({
    sql: `DELETE FROM settings WHERE key = ?`,
    bind: [cartKey(cashierId)],
  });
}
