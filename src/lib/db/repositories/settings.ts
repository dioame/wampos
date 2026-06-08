import type { SqliteDb } from "../client";

export interface StoreConfig {
  storeName: string;
  storeAddress: string;
  storeTin: string;
  storePhone: string;
  terminalId: string;
  receiptFooter: string;
  vatRatePercent: number;
  openingFloat: number;
  currency: string;
}

const DEFAULTS: StoreConfig = {
  storeName: "WamPOS Store",
  storeAddress: "",
  storeTin: "",
  storePhone: "",
  terminalId: "POS-01",
  receiptFooter: "Thank you for shopping!",
  vatRatePercent: 12,
  openingFloat: 2000,
  currency: "PHP",
};

export function getSetting(db: SqliteDb, key: string): string | null {
  const value = db.selectValue<string>(
    `SELECT value FROM settings WHERE key = ?`,
    [key],
  );
  return value ?? null;
}

export function setSetting(db: SqliteDb, key: string, value: string) {
  db.exec({
    sql: `INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`,
    bind: [key, value],
  });
}

export function getStoreConfig(db: SqliteDb): StoreConfig {
  const num = (key: string, fallback: number) => {
    const v = getSetting(db, key);
    const n = parseFloat(v ?? "");
    return Number.isFinite(n) ? n : fallback;
  };

  return {
    storeName: getSetting(db, "store_name") ?? DEFAULTS.storeName,
    storeAddress: getSetting(db, "store_address") ?? DEFAULTS.storeAddress,
    storeTin: getSetting(db, "store_tin") ?? DEFAULTS.storeTin,
    storePhone: getSetting(db, "store_phone") ?? DEFAULTS.storePhone,
    terminalId: getSetting(db, "terminal_id") ?? DEFAULTS.terminalId,
    receiptFooter: getSetting(db, "receipt_footer") ?? DEFAULTS.receiptFooter,
    vatRatePercent: num("vat_rate", DEFAULTS.vatRatePercent),
    openingFloat: num("opening_float", DEFAULTS.openingFloat),
    currency: getSetting(db, "currency") ?? DEFAULTS.currency,
  };
}

/** @deprecated Use getStoreConfig */
export function getStoreInfo(db: SqliteDb) {
  const c = getStoreConfig(db);
  return {
    name: c.storeName,
    address: c.storeAddress,
    tin: c.storeTin,
    terminalId: c.terminalId,
    phone: c.storePhone,
    receiptFooter: c.receiptFooter,
    vatRatePercent: c.vatRatePercent,
  };
}

export function getVatRate(db: SqliteDb): number {
  return getStoreConfig(db).vatRatePercent / 100;
}

export function saveStoreConfig(db: SqliteDb, config: StoreConfig) {
  const entries: [string, string][] = [
    ["store_name", config.storeName.trim()],
    ["store_address", config.storeAddress.trim()],
    ["store_tin", config.storeTin.trim()],
    ["store_phone", config.storePhone.trim()],
    ["terminal_id", config.terminalId.trim()],
    ["receipt_footer", config.receiptFooter.trim()],
    ["vat_rate", String(Math.max(0, Math.min(100, config.vatRatePercent)))],
    ["opening_float", String(Math.max(0, config.openingFloat))],
    ["currency", config.currency.trim() || "PHP"],
  ];

  for (const [key, value] of entries) {
    setSetting(db, key, value);
  }
}

export { getStaffUsers, validateLogin } from "./users";
export type { StaffUser } from "@/lib/auth/types";
