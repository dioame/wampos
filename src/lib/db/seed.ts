import { nanoid } from "nanoid";
import type { SqliteDb } from "./client";

const now = () => new Date().toISOString();

const SEED_PRODUCTS = [
  {
    sku: "BV-005432",
    barcode: "4800016004543",
    name: "Coca-Cola 1.5L",
    short_name: "Coke 1.5L",
    category: "Beverages",
    brand: "Coca-Cola",
    selling_price: 65,
    cost_price: 48,
    stock_on_hand: 120,
  },
  {
    sku: "PR-001100",
    barcode: "001-PR-000100-1",
    name: "Organic Tomatoes",
    short_name: "Org Tomatoes",
    category: "Fresh Produce",
    brand: "Local",
    selling_price: 120,
    cost_price: 85,
    stock_on_hand: 45,
    is_weighed: 1,
    price_per_kg: 120,
    uom: "KG",
  },
  {
    sku: "BK-002211",
    barcode: "4802561012345",
    name: "Gardenia Wheat Bread",
    short_name: "Wheat Bread",
    category: "Bakery",
    brand: "Gardenia",
    selling_price: 65,
    cost_price: 42,
    stock_on_hand: 30,
  },
  {
    sku: "GR-008891",
    barcode: "4800888123456",
    name: "Lucky Me Pancit Canton",
    short_name: "Pancit Canton",
    category: "Dry Groceries",
    brand: "Lucky Me",
    selling_price: 17.5,
    cost_price: 12,
    stock_on_hand: 200,
  },
  {
    sku: "GR-001234",
    barcode: "4006381333931",
    name: "Organic Brown Rice 2kg",
    short_name: "Brown Rice 2kg",
    category: "Dry Groceries",
    brand: "Harvest",
    selling_price: 189,
    cost_price: 145,
    stock_on_hand: 55,
  },
  {
    sku: "DY-002100",
    barcode: "4800888999001",
    name: "Fresh Milk 1L",
    short_name: "Fresh Milk 1L",
    category: "Dairy & Chilled",
    brand: "Dairy Best",
    selling_price: 89,
    cost_price: 62,
    stock_on_hand: 80,
    vat_class: "exempt" as const,
  },
  {
    sku: "GR-001235",
    barcode: "4800888999002",
    name: "White Rice 5kg",
    short_name: "White Rice 5kg",
    category: "Dry Groceries",
    brand: "Harvest",
    selling_price: 285,
    cost_price: 195,
    stock_on_hand: 40,
  },
  {
    sku: "FZ-003301",
    barcode: "4800888999003",
    name: "Magnolia Ice Cream 1.4L",
    short_name: "Ice Cream 1.4L",
    category: "Frozen Foods",
    brand: "Magnolia",
    selling_price: 195,
    cost_price: 140,
    stock_on_hand: 25,
  },
  {
    sku: "MT-004501",
    barcode: "4800888999004",
    name: "Chicken Breast 1kg",
    short_name: "Chicken Breast",
    category: "Meat & Poultry",
    brand: "Fresh Farms",
    selling_price: 220,
    cost_price: 165,
    stock_on_hand: 18,
    is_weighed: 1,
    price_per_kg: 220,
    uom: "KG",
  },
  {
    sku: "SC-005601",
    barcode: "4800888999005",
    name: "Tilapia Fresh 1kg",
    short_name: "Tilapia 1kg",
    category: "Seafood",
    brand: "Coastal",
    selling_price: 180,
    cost_price: 130,
    stock_on_hand: 12,
    is_weighed: 1,
    price_per_kg: 180,
    uom: "KG",
  },
  {
    sku: "GR-008892",
    barcode: "4800888999006",
    name: "Century Tuna Flakes 155g",
    short_name: "Tuna Flakes",
    category: "Dry Groceries",
    brand: "Century",
    selling_price: 42,
    cost_price: 28,
    stock_on_hand: 150,
  },
  {
    sku: "BV-005433",
    barcode: "4800888999007",
    name: "C2 Green Tea 500ml",
    short_name: "C2 Green Tea",
    category: "Beverages",
    brand: "Universal Robina",
    selling_price: 22,
    cost_price: 15,
    stock_on_hand: 90,
  },
];

export async function seedDatabase(db: SqliteDb) {
  const seeded = db.selectValue<string>(
    "SELECT value FROM settings WHERE key = 'seeded'",
  );

  if (seeded === "true") return;

  const ts = now();

  for (const p of SEED_PRODUCTS) {
    const id = nanoid();
    db.exec({
      sql: `INSERT INTO products (
        id, sku, barcode, name, short_name, category, brand, uom,
        cost_price, selling_price, vat_class, stock_on_hand, min_stock,
        is_weighed, price_per_kg, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      bind: [
        id,
        p.sku,
        p.barcode,
        p.name,
        p.short_name,
        p.category,
        p.brand,
        p.uom ?? "EA",
        p.cost_price,
        p.selling_price,
        p.vat_class ?? "vatable",
        p.stock_on_hand,
        10,
        p.is_weighed ?? 0,
        p.price_per_kg ?? null,
        ts,
        ts,
      ],
    });
  }

  const settings: [string, string][] = [
    ["seeded", "true"],
    ["store_name", "Fresh Mart Grocery"],
    ["store_address", "123 Maharlika Highway, Lipa City, Batangas"],
    ["store_tin", "123-456-789-000"],
    ["store_phone", "(043) 123-4567"],
    ["terminal_id", "POS-01"],
    ["receipt_footer", "Thank you! Please come again."],
    ["vat_rate", "12"],
    ["currency", "PHP"],
    ["or_counter", "0"],
    ["txn_counter", "0"],
    ["opening_float", "2000"],
    ["cashier_session", "open"],
  ];

  for (const [key, value] of settings) {
    db.exec({
      sql: `INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`,
      bind: [key, value],
    });
  }

  db.exec({
    sql: `INSERT OR REPLACE INTO settings (key, value) VALUES ('staff_users', ?)`,
    bind: [
      JSON.stringify([
        { id: "C001", pin: "1234", name: "Juan Dela Cruz", role: "cashier", active: true },
        { id: "S001", pin: "5678", name: "Maria Santos", role: "supervisor", active: true },
        { id: "A001", pin: "0000", name: "Store Admin", role: "admin", active: true },
      ]),
    ],
  });
}
