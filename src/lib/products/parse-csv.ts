import type { ProductInput } from "@/lib/db/repositories/products";
import type { VatClass } from "@/lib/db/types";

export interface CsvParseResult {
  rows: ProductInput[];
  errors: string[];
}

const HEADERS: Record<string, keyof ProductInput | "skip"> = {
  sku: "sku",
  barcode: "barcode",
  name: "name",
  short_name: "short_name",
  shortname: "short_name",
  category: "category",
  brand: "brand",
  uom: "uom",
  cost_price: "cost_price",
  cost: "cost_price",
  selling_price: "selling_price",
  price: "selling_price",
  vat_class: "vat_class",
  stock_on_hand: "stock_on_hand",
  stock: "stock_on_hand",
  min_stock: "min_stock",
  is_weighed: "is_weighed",
  weighed: "is_weighed",
  price_per_kg: "price_per_kg",
};

function parseBool(val: string): boolean {
  const v = val.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "y";
}

function parseNum(val: string, fallback = 0): number {
  const n = parseFloat(val.replace(/,/g, ""));
  return Number.isFinite(n) ? n : fallback;
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (c === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
      continue;
    }
    cur += c;
  }
  out.push(cur.trim());
  return out;
}

export function parseProductsCsv(text: string): CsvParseResult {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { rows: [], errors: ["CSV must include a header row and at least one product row."] };
  }

  const headerCells = splitCsvLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/\s+/g, "_"),
  );
  const colMap = headerCells.map((h) => HEADERS[h] ?? "skip");

  if (!colMap.includes("sku") || !colMap.includes("name")) {
    return {
      rows: [],
      errors: ["CSV must include at least sku and name columns."],
    };
  }

  const rows: ProductInput[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const record: Record<string, string> = {};
    colMap.forEach((key, idx) => {
      if (key !== "skip" && cells[idx] !== undefined) {
        record[key] = cells[idx];
      }
    });

    const sku = record.sku?.trim();
    const name = record.name?.trim();
    if (!sku || !name) {
      errors.push(`Row ${i + 1}: missing sku or name — skipped.`);
      continue;
    }

    const isWeighed = record.is_weighed ? parseBool(record.is_weighed) : false;
    const vat = (record.vat_class?.trim().toLowerCase() ?? "vatable") as VatClass;
    const vatClass: VatClass =
      vat === "exempt" || vat === "zero_rated" ? vat : "vatable";

    rows.push({
      sku,
      barcode: record.barcode?.trim() || null,
      name,
      short_name: record.short_name?.trim() || name.slice(0, 40),
      category: record.category?.trim() || "Dry Groceries",
      brand: record.brand?.trim() ?? "",
      uom: record.uom?.trim() || "EA",
      cost_price: parseNum(record.cost_price ?? "0"),
      selling_price: parseNum(record.selling_price ?? "0"),
      vat_class: vatClass,
      stock_on_hand: Math.max(0, Math.floor(parseNum(record.stock_on_hand ?? "0"))),
      min_stock: Math.max(0, Math.floor(parseNum(record.min_stock ?? "10"))),
      is_weighed: isWeighed,
      price_per_kg: record.price_per_kg ? parseNum(record.price_per_kg) : null,
      is_active: true,
    });
  }

  return { rows, errors };
}

export const PRODUCT_CSV_TEMPLATE = `sku,barcode,name,short_name,category,brand,uom,cost_price,selling_price,vat_class,stock_on_hand,min_stock,is_weighed,price_per_kg
GR-NEW001,4800016004999,Sample Item,Sample,Dry Groceries,Generic,EA,10,15,vatable,50,10,0,
`;
