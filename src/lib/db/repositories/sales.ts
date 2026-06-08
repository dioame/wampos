import { nanoid } from "nanoid";
import type { SqliteDb } from "../client";
import type { CartLine, PaymentMethod, Sale, SaleItem, Payment } from "../types";
import { calculateTaxBreakdown } from "@/lib/pos/tax";
import { getVatRate } from "./settings";
import { decrementStock } from "./products";
import { flushDatabase, notifySaleCompleted } from "../persist";

function nextCounter(db: SqliteDb, key: string): number {
  const current = db.selectValue<string>(`SELECT value FROM settings WHERE key = ?`, [
    key,
  ]);
  const next = (parseInt(current ?? "0", 10) || 0) + 1;
  db.exec({
    sql: `INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`,
    bind: [key, String(next)],
  });
  return next;
}

export function generateOrNumber(db: SqliteDb): string {
  const n = nextCounter(db, "or_counter");
  const year = new Date().getFullYear();
  return `${String(n).padStart(6, "0")}-${year}-${String(n).padStart(6, "0")}`;
}

export function generateTxnId(db: SqliteDb): string {
  const n = nextCounter(db, "txn_counter");
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `TXN-${date}-${String(n).padStart(6, "0")}`;
}

export interface CompleteSaleInput {
  cart: CartLine[];
  discountTotal?: number;
  cashierId: string;
  cashierName: string;
  paymentMethod: PaymentMethod;
  tendered?: number;
  reference?: string;
}

export interface CompleteSaleResult {
  sale: Sale;
  items: SaleItem[];
  payment: Payment;
}

export function completeSale(
  db: SqliteDb,
  input: CompleteSaleInput,
): CompleteSaleResult {
  const saleId = nanoid();
  const orNumber = generateOrNumber(db);
  const txnId = generateTxnId(db);
  const createdAt = new Date().toISOString();
  const discountTotal = input.discountTotal ?? 0;

  const taxLines = input.cart.map((line) => ({
    lineTotal: line.lineTotal,
    vatClass: line.product.vat_class,
  }));
  const tax = calculateTaxBreakdown(taxLines, discountTotal, getVatRate(db));

  db.exec({
    sql: `INSERT INTO sales (
      id, or_number, txn_id, cashier_id, cashier_name,
      subtotal, discount_total, vatable_sales, vat_exempt_sales, vat_amount,
      total, status, synced, offline, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', 0, 1, ?)`,
    bind: [
      saleId,
      orNumber,
      txnId,
      input.cashierId,
      input.cashierName,
      tax.subtotal,
      discountTotal,
      tax.vatableSales,
      tax.vatExemptSales,
      tax.vatAmount,
      tax.total,
      createdAt,
    ],
  });

  const items: SaleItem[] = [];

  for (const line of input.cart) {
    const itemId = nanoid();
    const qty = line.weightKg ?? line.quantity;
    db.exec({
      sql: `INSERT INTO sale_items (
        id, sale_id, product_id, sku, product_name, quantity,
        unit_price, line_total, discount, vat_class, weight_kg
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      bind: [
        itemId,
        saleId,
        line.product.id,
        line.product.sku,
        line.product.name,
        qty,
        line.product.is_weighed
          ? (line.product.price_per_kg ?? line.product.selling_price)
          : line.product.selling_price,
        line.lineTotal,
        line.discount,
        line.product.vat_class,
        line.weightKg ?? null,
      ],
    });
    decrementStock(db, line.product.id, qty);
    items.push({
      id: itemId,
      sale_id: saleId,
      product_id: line.product.id,
      sku: line.product.sku,
      product_name: line.product.name,
      quantity: qty,
      unit_price: line.product.selling_price,
      line_total: line.lineTotal,
      discount: line.discount,
      vat_class: line.product.vat_class,
      weight_kg: line.weightKg ?? null,
    });
  }

  const change =
    input.paymentMethod === "CASH" && input.tendered != null
      ? Math.max(0, input.tendered - tax.total)
      : 0;

  const paymentId = nanoid();
  db.exec({
    sql: `INSERT INTO payments (
      id, sale_id, method, amount, tendered, change_amount, reference, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    bind: [
      paymentId,
      saleId,
      input.paymentMethod,
      tax.total,
      input.tendered ?? null,
      change,
      input.reference ?? null,
      createdAt,
    ],
  });

  const payload = JSON.stringify({
    saleId,
    orNumber,
    txnId,
    total: tax.total,
    items: items.length,
  });

  db.exec({
    sql: `INSERT INTO sync_queue (
      id, entity_type, entity_id, action, payload, status, attempts, created_at, updated_at
    ) VALUES (?, 'sale', ?, 'create', ?, 'pending', 0, ?, ?)`,
    bind: [nanoid(), saleId, payload, createdAt, createdAt],
  });

  const sale = db.selectObjects<Sale>(`SELECT * FROM sales WHERE id = ?`, [
    saleId,
  ])[0];

  const payment = db.selectObjects<Payment>(
    `SELECT * FROM payments WHERE id = ?`,
    [paymentId],
  )[0];

  void flushDatabase(db);
  notifySaleCompleted();

  return { sale, items, payment };
}

export function getSalesHistory(db: SqliteDb, limit = 50): Sale[] {
  return db.selectObjects<Sale>(
    `SELECT * FROM sales ORDER BY created_at DESC LIMIT ?`,
    [limit],
  );
}

export function getSaleWithDetails(db: SqliteDb, saleId: string) {
  const sale = db.selectObjects<Sale>(`SELECT * FROM sales WHERE id = ?`, [
    saleId,
  ])[0];
  if (!sale) return null;
  const items = db.selectObjects<SaleItem>(
    `SELECT * FROM sale_items WHERE sale_id = ?`,
    [saleId],
  );
  const payments = db.selectObjects<Payment>(
    `SELECT * FROM payments WHERE sale_id = ?`,
    [saleId],
  );
  return { sale, items, payments };
}
