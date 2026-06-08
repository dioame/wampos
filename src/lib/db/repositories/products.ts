import { nanoid } from "nanoid";
import type { SqliteDb } from "../client";
import type { Product, VatClass } from "../types";

export interface ProductInput {
  sku: string;
  barcode?: string | null;
  name: string;
  short_name: string;
  category: string;
  brand?: string;
  uom?: string;
  cost_price: number;
  selling_price: number;
  vat_class?: VatClass;
  stock_on_hand: number;
  min_stock?: number;
  is_weighed?: boolean;
  price_per_kg?: number | null;
  is_active?: boolean;
}

function skuExists(db: SqliteDb, sku: string, excludeId?: string): boolean {
  const rows = db.selectObjects<Product>(
    excludeId
      ? `SELECT id FROM products WHERE sku = ? AND id != ? LIMIT 1`
      : `SELECT id FROM products WHERE sku = ? LIMIT 1`,
    excludeId ? [sku, excludeId] : [sku],
  );
  return rows.length > 0;
}

export function getAllProducts(db: SqliteDb, activeOnly = true): Product[] {
  const sql = activeOnly
    ? `SELECT * FROM products WHERE is_active = 1 ORDER BY category, name`
    : `SELECT * FROM products ORDER BY category, name`;
  return db.selectObjects<Product>(sql);
}

export function getProductsByCategory(db: SqliteDb): Record<string, Product[]> {
  const products = getAllProducts(db);
  return products.reduce<Record<string, Product[]>>((acc, p) => {
    if (!acc[p.category]) acc[p.category] = [];
    acc[p.category].push(p);
    return acc;
  }, {});
}

export function getProductCategories(db: SqliteDb): string[] {
  return db
    .selectObjects<{ category: string }>(
      `SELECT DISTINCT category FROM products WHERE is_active = 1 ORDER BY category`,
    )
    .map((r) => r.category);
}

export function findProductByBarcode(db: SqliteDb, code: string): Product | null {
  const trimmed = code.trim();
  const byBarcode = db.selectObjects<Product>(
    `SELECT * FROM products WHERE barcode = ? AND is_active = 1 LIMIT 1`,
    [trimmed],
  )[0];
  if (byBarcode) return byBarcode;

  const bySku = db.selectObjects<Product>(
    `SELECT * FROM products WHERE sku = ? AND is_active = 1 LIMIT 1`,
    [trimmed],
  )[0];
  return bySku ?? null;
}

export const PRODUCT_SEARCH_LIMIT = 20;

export function searchProducts(db: SqliteDb, query: string, limit = PRODUCT_SEARCH_LIMIT): Product[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const q = `%${trimmed.toLowerCase()}%`;
  return db.selectObjects<Product>(
    `SELECT * FROM products
     WHERE is_active = 1 AND (
       LOWER(name) LIKE ? OR LOWER(short_name) LIKE ? OR
       LOWER(sku) LIKE ? OR barcode LIKE ?
     )
     ORDER BY name LIMIT ?`,
    [q, q, q, `%${trimmed}%`, limit],
  );
}

export function getProductById(db: SqliteDb, id: string): Product | null {
  return db.selectObjects<Product>(`SELECT * FROM products WHERE id = ?`, [id])[0] ?? null;
}

export function createProduct(db: SqliteDb, input: ProductInput): Product {
  if (skuExists(db, input.sku.trim())) {
    throw new Error(`SKU "${input.sku}" already exists`);
  }
  const id = nanoid();
  const ts = new Date().toISOString();
  const isWeighed = input.is_weighed ? 1 : 0;

  db.exec({
    sql: `INSERT INTO products (
      id, sku, barcode, name, short_name, category, brand, uom,
      cost_price, selling_price, vat_class, stock_on_hand, min_stock,
      is_weighed, price_per_kg, is_active, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    bind: [
      id,
      input.sku.trim(),
      input.barcode?.trim() || null,
      input.name.trim(),
      input.short_name.trim(),
      input.category.trim(),
      input.brand?.trim() ?? "",
      input.uom?.trim() ?? "EA",
      input.cost_price,
      input.selling_price,
      input.vat_class ?? "vatable",
      input.stock_on_hand,
      input.min_stock ?? 10,
      isWeighed,
      isWeighed ? (input.price_per_kg ?? input.selling_price) : null,
      ts,
      ts,
    ],
  });

  queueProductSync(db, id, "create");
  return getProductById(db, id)!;
}

export function updateProduct(db: SqliteDb, id: string, input: ProductInput): Product {
  if (skuExists(db, input.sku.trim(), id)) {
    throw new Error(`SKU "${input.sku}" already exists`);
  }
  const ts = new Date().toISOString();
  const isWeighed = input.is_weighed ? 1 : 0;
  const isActive = input.is_active !== false ? 1 : 0;

  db.exec({
    sql: `UPDATE products SET
      sku = ?, barcode = ?, name = ?, short_name = ?, category = ?, brand = ?, uom = ?,
      cost_price = ?, selling_price = ?, vat_class = ?, stock_on_hand = ?, min_stock = ?,
      is_weighed = ?, price_per_kg = ?, is_active = ?, updated_at = ?
    WHERE id = ?`,
    bind: [
      input.sku.trim(),
      input.barcode?.trim() || null,
      input.name.trim(),
      input.short_name.trim(),
      input.category.trim(),
      input.brand?.trim() ?? "",
      input.uom?.trim() ?? "EA",
      input.cost_price,
      input.selling_price,
      input.vat_class ?? "vatable",
      input.stock_on_hand,
      input.min_stock ?? 10,
      isWeighed,
      isWeighed ? (input.price_per_kg ?? input.selling_price) : null,
      isActive,
      ts,
      id,
    ],
  });

  queueProductSync(db, id, "update");
  return getProductById(db, id)!;
}

export function setProductActive(db: SqliteDb, id: string, active: boolean) {
  db.exec({
    sql: `UPDATE products SET is_active = ?, updated_at = ? WHERE id = ?`,
    bind: [active ? 1 : 0, new Date().toISOString(), id],
  });
  queueProductSync(db, id, active ? "activate" : "deactivate");
}

export interface BulkImportResult {
  created: number;
  updated: number;
  skipped: number;
  errors: string[];
}

export function bulkImportProducts(
  db: SqliteDb,
  rows: ProductInput[],
  mode: "create" | "upsert" = "upsert",
): BulkImportResult {
  const result: BulkImportResult = { created: 0, updated: 0, skipped: 0, errors: [] };

  for (const row of rows) {
    try {
      if (row.selling_price <= 0) {
        result.skipped++;
        result.errors.push(`${row.sku}: selling price must be > 0`);
        continue;
      }
      const existing = db.selectObjects<Product>(
        `SELECT * FROM products WHERE sku = ? LIMIT 1`,
        [row.sku.trim()],
      )[0];

      if (existing) {
        if (mode === "create") {
          result.skipped++;
          result.errors.push(`${row.sku}: already exists (skipped)`);
          continue;
        }
        updateProduct(db, existing.id, row);
        result.updated++;
      } else {
        createProduct(db, row);
        result.created++;
      }
    } catch (err) {
      result.skipped++;
      result.errors.push(
        `${row.sku}: ${err instanceof Error ? err.message : "import failed"}`,
      );
    }
  }

  return result;
}

function queueProductSync(db: SqliteDb, productId: string, action: string) {
  const ts = new Date().toISOString();
  db.exec({
    sql: `INSERT INTO sync_queue (
      id, entity_type, entity_id, action, payload, status, attempts, created_at, updated_at
    ) VALUES (?, 'product', ?, ?, ?, 'pending', 0, ?, ?)`,
    bind: [nanoid(), productId, action, JSON.stringify({ productId, action }), ts, ts],
  });
}

export function decrementStock(
  db: SqliteDb,
  productId: string,
  quantity: number,
) {
  db.exec({
    sql: `UPDATE products SET stock_on_hand = MAX(0, stock_on_hand - ?), updated_at = ? WHERE id = ?`,
    bind: [quantity, new Date().toISOString(), productId],
  });
}
