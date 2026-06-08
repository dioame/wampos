export type VatClass = "vatable" | "exempt" | "zero_rated";
export type PaymentMethod = "CASH" | "GCASH" | "MAYA" | "CC" | "DC" | "SPLIT";
export type SyncStatus = "pending" | "syncing" | "synced" | "failed";

export interface Product {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  short_name: string;
  category: string;
  brand: string;
  uom: string;
  cost_price: number;
  selling_price: number;
  vat_class: VatClass;
  stock_on_hand: number;
  min_stock: number;
  is_weighed: number;
  price_per_kg: number | null;
  is_active: number;
  image_url: string | null;
}

export interface Sale {
  id: string;
  or_number: string;
  txn_id: string;
  cashier_id: string;
  cashier_name: string;
  subtotal: number;
  discount_total: number;
  vatable_sales: number;
  vat_exempt_sales: number;
  vat_amount: number;
  total: number;
  status: string;
  synced: number;
  offline: number;
  created_at: string;
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string | null;
  sku: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  discount: number;
  vat_class: VatClass;
  weight_kg: number | null;
}

export interface Payment {
  id: string;
  sale_id: string;
  method: PaymentMethod;
  amount: number;
  tendered: number | null;
  change_amount: number;
  reference: string | null;
  created_at: string;
}

export interface SyncQueueItem {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  payload: string;
  status: SyncStatus;
  attempts: number;
  last_error: string | null;
  created_at: string;
}

export interface CartLine {
  product: Product;
  quantity: number;
  weightKg?: number;
  lineTotal: number;
  discount: number;
}
