import type { SqliteDb } from "../client";
import type { PaymentMethod } from "../types";

export interface ReportDateRange {
  from: string;
  to: string;
}

export interface SalesSummary {
  transactionCount: number;
  grossSales: number;
  subtotal: number;
  discountTotal: number;
  vatAmount: number;
  vatableSales: number;
  vatExemptSales: number;
  avgTicket: number;
}

export interface PaymentBreakdown {
  method: PaymentMethod;
  count: number;
  total: number;
}

export interface CashierBreakdown {
  cashier_id: string;
  cashier_name: string;
  count: number;
  total: number;
}

export interface DailySales {
  date: string;
  count: number;
  total: number;
}

export interface TopProductRow {
  sku: string;
  product_name: string;
  qty: number;
  revenue: number;
}

export interface LowStockRow {
  sku: string;
  short_name: string;
  category: string;
  stock_on_hand: number;
  min_stock: number;
  selling_price: number;
}

function rangeBind(range: ReportDateRange): [string, string] {
  return [range.from, range.to];
}

export function getSalesSummary(db: SqliteDb, range: ReportDateRange): SalesSummary {
  const row = db.selectObjects<{
    transactionCount: number;
    grossSales: number;
    subtotal: number;
    discountTotal: number;
    vatAmount: number;
    vatableSales: number;
    vatExemptSales: number;
  }>(
    `SELECT
      COUNT(*) AS transactionCount,
      COALESCE(SUM(total), 0) AS grossSales,
      COALESCE(SUM(subtotal), 0) AS subtotal,
      COALESCE(SUM(discount_total), 0) AS discountTotal,
      COALESCE(SUM(vat_amount), 0) AS vatAmount,
      COALESCE(SUM(vatable_sales), 0) AS vatableSales,
      COALESCE(SUM(vat_exempt_sales), 0) AS vatExemptSales
    FROM sales
    WHERE status = 'completed' AND created_at >= ? AND created_at < ?`,
    rangeBind(range),
  )[0];

  const count = row?.transactionCount ?? 0;
  const gross = row?.grossSales ?? 0;

  return {
    transactionCount: count,
    grossSales: gross,
    subtotal: row?.subtotal ?? 0,
    discountTotal: row?.discountTotal ?? 0,
    vatAmount: row?.vatAmount ?? 0,
    vatableSales: row?.vatableSales ?? 0,
    vatExemptSales: row?.vatExemptSales ?? 0,
    avgTicket: count > 0 ? gross / count : 0,
  };
}

export function getPaymentBreakdown(
  db: SqliteDb,
  range: ReportDateRange,
): PaymentBreakdown[] {
  return db.selectObjects<PaymentBreakdown>(
    `SELECT p.method AS method, COUNT(*) AS count, COALESCE(SUM(p.amount), 0) AS total
     FROM payments p
     INNER JOIN sales s ON s.id = p.sale_id
     WHERE s.status = 'completed' AND s.created_at >= ? AND s.created_at < ?
     GROUP BY p.method
     ORDER BY total DESC`,
    rangeBind(range),
  );
}

export function getCashierBreakdown(
  db: SqliteDb,
  range: ReportDateRange,
): CashierBreakdown[] {
  return db.selectObjects<CashierBreakdown>(
    `SELECT cashier_id, cashier_name, COUNT(*) AS count, COALESCE(SUM(total), 0) AS total
     FROM sales
     WHERE status = 'completed' AND created_at >= ? AND created_at < ?
     GROUP BY cashier_id, cashier_name
     ORDER BY total DESC`,
    rangeBind(range),
  );
}

export function getDailySales(db: SqliteDb, range: ReportDateRange): DailySales[] {
  return db.selectObjects<DailySales>(
    `SELECT DATE(created_at) AS date, COUNT(*) AS count, COALESCE(SUM(total), 0) AS total
     FROM sales
     WHERE status = 'completed' AND created_at >= ? AND created_at < ?
     GROUP BY DATE(created_at)
     ORDER BY date ASC`,
    rangeBind(range),
  );
}

export function getTopProducts(
  db: SqliteDb,
  range: ReportDateRange,
  limit = 15,
): TopProductRow[] {
  return db.selectObjects<TopProductRow>(
    `SELECT si.sku, si.product_name,
      COALESCE(SUM(si.quantity), 0) AS qty,
      COALESCE(SUM(si.line_total), 0) AS revenue
     FROM sale_items si
     INNER JOIN sales s ON s.id = si.sale_id
     WHERE s.status = 'completed' AND s.created_at >= ? AND s.created_at < ?
     GROUP BY si.sku, si.product_name
     ORDER BY revenue DESC
     LIMIT ?`,
    [...rangeBind(range), limit],
  );
}

export function getLowStockProducts(db: SqliteDb, limit = 20): LowStockRow[] {
  return db.selectObjects<LowStockRow>(
    `SELECT sku, short_name, category, stock_on_hand, min_stock, selling_price
     FROM products
     WHERE is_active = 1 AND stock_on_hand <= min_stock
     ORDER BY stock_on_hand ASC, short_name ASC
     LIMIT ?`,
    [limit],
  );
}
